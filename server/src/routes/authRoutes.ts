import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { PlanCode, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { generateInviteCode, slugifyCoupleNames } from '../lib/constants.js';
import { logSystemEvent } from '../lib/logger.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { toPublicUploadUrl, uploadImage } from '../middleware/upload.js';
import { getCoupleEntitlements } from '../services/planService.js';

export const authRouter = Router();

const registerSchema = z.object({
  partner1Name: z.string().min(2, 'Informe o nome da primeira pessoa').max(80),
  partner2Name: z.string().min(2, 'Informe o nome da segunda pessoa').max(80),
  email: z.string().email('E-mail inválido').toLowerCase(),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres').max(120),
  relationshipStartDate: z.string().min(4, 'Informe a data de início do namoro'),
  storyDescription: z.string().min(5, 'Conte um pouquinho da história de vocês').max(1200),
  lgpdConsent: z.union([z.boolean(), z.string()]).refine((val) => val === true || val === 'true', {
    message: 'É necessário aceitar a Política de Privacidade (LGPD)',
  }),
});

async function buildUniqueSlug(baseName1: string, baseName2: string): Promise<string> {
  const base = slugifyCoupleNames(baseName1, baseName2);
  let candidate = base;
  let counter = 1;
  while (await prisma.couple.findUnique({ where: { slug: candidate } })) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

async function buildUniqueInviteCode(): Promise<string> {
  let code = generateInviteCode();
  while (await prisma.couple.findUnique({ where: { inviteCode: code } })) {
    code = generateInviteCode();
  }
  return code;
}

authRouter.post(
  '/register',
  uploadImage.fields([
    { name: 'partner1Avatar', maxCount: 1 },
    { name: 'partner2Avatar', maxCount: 1 },
    { name: 'coverPhoto', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
      if (settings && !settings.allowRegistrations) {
        res.status(403).json({ error: 'Novos cadastros estão temporariamente pausados.' });
        return;
      }

      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
        return;
      }

      const data = parsed.data;
      const existing = await prisma.user.findUnique({ where: { email: data.email } });
      if (existing) {
        res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
        return;
      }

      const startDate = new Date(data.relationshipStartDate);
      if (Number.isNaN(startDate.getTime())) {
        res.status(400).json({ error: 'Data de início do relacionamento inválida.' });
        return;
      }

      const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
      const partner1AvatarUrl = files.partner1Avatar?.[0] ? toPublicUploadUrl(files.partner1Avatar[0].path) : null;
      const partner2AvatarUrl = files.partner2Avatar?.[0] ? toPublicUploadUrl(files.partner2Avatar[0].path) : null;
      const coverPhotoUrl = files.coverPhoto?.[0] ? toPublicUploadUrl(files.coverPhoto[0].path) : null;
      const initialBytes =
        (files.partner1Avatar?.[0]?.size || 0) +
        (files.partner2Avatar?.[0]?.size || 0) +
        (files.coverPhoto?.[0]?.size || 0);

      const passwordHash = await bcrypt.hash(data.password, 12);
      const slug = await buildUniqueSlug(data.partner1Name, data.partner2Name);
      const inviteCode = await buildUniqueInviteCode();
      const freePlan = await prisma.plan.findUnique({ where: { code: PlanCode.FREE } });

      const result = await prisma.$transaction(async (tx) => {
        const couple = await tx.couple.create({
          data: {
            slug,
            inviteCode,
            partner1Name: data.partner1Name.trim(),
            partner2Name: data.partner2Name.trim(),
            partner1AvatarUrl,
            partner2AvatarUrl,
            coverPhotoUrl,
            relationshipStartDate: startDate,
            storyDescription: data.storyDescription.trim(),
            storageUsedBytes: BigInt(initialBytes),
          },
        });

        const user = await tx.user.create({
          data: {
            name: data.partner1Name.trim(),
            email: data.email,
            passwordHash,
            role: UserRole.USER,
            avatarUrl: partner1AvatarUrl,
            coupleId: couple.id,
            partnerSlot: 1,
            lgpdConsentAt: new Date(),
          },
        });

        if (freePlan) {
          await tx.subscription.create({
            data: {
              coupleId: couple.id,
              planId: freePlan.id,
              status: 'ACTIVE',
              provider: 'FREE',
            },
          });
        }

        await tx.importantDate.create({
          data: {
            coupleId: couple.id,
            title: 'Início do Nosso Namoro',
            dateType: 'Início do namoro',
            eventDate: startDate,
            isRecurring: true,
            notes: 'O dia em que a nossa história começou oficialmente.',
          },
        });

        await tx.timelineEvent.create({
          data: {
            coupleId: couple.id,
            title: 'O começo da nossa história',
            eventDate: startDate,
            description: data.storyDescription.trim(),
            shortMessage: `${data.partner1Name.trim()} & ${data.partner2Name.trim()}`,
            photoUrl: coverPhotoUrl,
          },
        });

        return { couple, user };
      });

      await logSystemEvent({
        category: 'AUTH_REGISTER',
        message: `Novo casal cadastrado: ${result.couple.slug}`,
        userId: result.user.id,
        coupleId: result.couple.id,
      });

      const token = signToken({ userId: result.user.id, role: result.user.role });
      const entitlements = await getCoupleEntitlements(result.couple.id);

      res.status(201).json({
        token,
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          coupleId: result.user.coupleId,
          partnerSlot: result.user.partnerSlot,
          avatarUrl: result.user.avatarUrl,
        },
        couple: {
          ...result.couple,
          storageUsedBytes: Number(result.couple.storageUsedBytes),
        },
        entitlements,
      });
    } catch (err) {
      console.error('[RegisterError]', err);
      res.status(500).json({ error: 'Erro interno ao criar o espaço do casal.' });
    }
  }
);

authRouter.get('/invite/:code', async (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const couple = await prisma.couple.findUnique({
    where: { inviteCode: code },
    select: {
      id: true,
      slug: true,
      partner1Name: true,
      partner2Name: true,
      partner1AvatarUrl: true,
      coverPhotoUrl: true,
      relationshipStartDate: true,
      members: { select: { partnerSlot: true } },
    },
  });

  if (!couple) {
    res.status(404).json({ error: 'Código de convite não encontrado.' });
    return;
  }

  const slot2Taken = couple.members.some((m) => m.partnerSlot === 2);
  res.json({
    couple: {
      slug: couple.slug,
      partner1Name: couple.partner1Name,
      partner2Name: couple.partner2Name,
      partner1AvatarUrl: couple.partner1AvatarUrl,
      coverPhotoUrl: couple.coverPhotoUrl,
      relationshipStartDate: couple.relationshipStartDate,
      slot2Taken,
    },
  });
});

authRouter.post('/join-invite', uploadImage.single('avatar'), async (req, res) => {
  try {
    const schema = z.object({
      inviteCode: z.string().min(4),
      name: z.string().min(2).max(80),
      email: z.string().email().toLowerCase(),
      password: z.string().min(6).max(120),
      lgpdConsent: z.union([z.boolean(), z.string()]).refine((v) => v === true || v === 'true', {
        message: 'É necessário aceitar a Política de Privacidade (LGPD)',
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const { inviteCode, name, email, password } = parsed.data;
    const couple = await prisma.couple.findUnique({
      where: { inviteCode: inviteCode.trim().toUpperCase() },
      include: { members: true },
    });

    if (!couple) {
      res.status(404).json({ error: 'Código de convite inválido.' });
      return;
    }
    if (couple.members.length >= 2) {
      res.status(409).json({ error: 'Este espaço já possui os dois parceiros conectados.' });
      return;
    }

    const emailUsed = await prisma.user.findUnique({ where: { email } });
    if (emailUsed) {
      res.status(409).json({ error: 'Este e-mail já está em uso.' });
      return;
    }

    const avatarUrl = req.file ? toPublicUploadUrl(req.file.path) : couple.partner2AvatarUrl;
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: name.trim(),
          email,
          passwordHash,
          role: UserRole.USER,
          avatarUrl,
          coupleId: couple.id,
          partnerSlot: 2,
          lgpdConsentAt: new Date(),
        },
      });

      await tx.couple.update({
        where: { id: couple.id },
        data: {
          partner2Name: name.trim(),
          ...(avatarUrl ? { partner2AvatarUrl: avatarUrl } : {}),
          ...(req.file ? { storageUsedBytes: { increment: BigInt(req.file.size) } } : {}),
        },
      });

      return created;
    });

    await logSystemEvent({
      category: 'AUTH_INVITE_JOIN',
      message: `${user.name} entrou no espaço ${couple.slug} via convite.`,
      userId: user.id,
      coupleId: couple.id,
    });

    const token = signToken({ userId: user.id, role: user.role });
    const entitlements = await getCoupleEntitlements(couple.id);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        coupleId: user.coupleId,
        partnerSlot: user.partnerSlot,
        avatarUrl: user.avatarUrl,
      },
      entitlements,
    });
  } catch (err) {
    console.error('[JoinInviteError]', err);
    res.status(500).json({ error: 'Não foi possível concluir o ingresso pelo convite.' });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email().toLowerCase(),
      password: z.string().min(1),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informe e-mail e senha válidos.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { couple: true },
    });

    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken({ userId: user.id, role: user.role });
    const entitlements = user.coupleId ? await getCoupleEntitlements(user.coupleId) : null;

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        coupleId: user.coupleId,
        partnerSlot: user.partnerSlot,
        avatarUrl: user.avatarUrl,
      },
      couple: user.couple
        ? {
            ...user.couple,
            storageUsedBytes: Number(user.couple.storageUsedBytes),
          }
        : null,
      entitlements,
    });
  } catch (err) {
    console.error('[LoginError]', err);
    res.status(500).json({ error: 'Erro ao realizar login.' });
  }
});

authRouter.post('/forgot-password', async (req, res) => {
  const schema = z.object({ email: z.string().email().toLowerCase() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Informe um e-mail válido.' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  let devResetLink: string | undefined;

  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const appUrl = process.env.APP_URL || 'http://localhost:5173';
    if (process.env.NODE_ENV !== 'production') {
      devResetLink = `${appUrl}/redefinir-senha?token=${rawToken}`;
    }

    await logSystemEvent({
      category: 'AUTH_PASSWORD_RESET_REQUEST',
      message: `Solicitação de redefinição de senha para ${user.email}`,
      userId: user.id,
    });
  }

  res.json({
    message: 'Se o e-mail estiver cadastrado, enviamos as instruções para redefinir sua senha.',
    ...(devResetLink ? { devResetLink } : {}),
  });
});

authRouter.post('/reset-password', async (req, res) => {
  const schema = z.object({
    token: z.string().min(10),
    password: z.string().min(6).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Token ou senha inválidos.' });
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    res.status(400).json({ error: 'Este link de recuperação expirou ou já foi utilizado.' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  res.json({ message: 'Senha atualizada com sucesso! Agora você já pode entrar.' });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = req.user!;
  const couple = user.coupleId
    ? await prisma.couple.findUnique({
        where: { id: user.coupleId },
        include: {
          members: {
            select: { id: true, name: true, email: true, partnerSlot: true, avatarUrl: true },
          },
        },
      })
    : null;

  const entitlements = user.coupleId ? await getCoupleEntitlements(user.coupleId) : null;

  res.json({
    user,
    couple: couple ? { ...couple, storageUsedBytes: Number(couple.storageUsedBytes) } : null,
    entitlements,
  });
});
