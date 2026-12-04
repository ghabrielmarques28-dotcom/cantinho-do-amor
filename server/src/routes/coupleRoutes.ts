import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { generateInviteCode } from '../lib/constants.js';
import { calculateRelationshipDuration } from '../lib/relationship.js';
import { logSystemEvent } from '../lib/logger.js';
import { optionalAuth, requireAuth, requireCouple } from '../middleware/auth.js';
import { safeDeleteUpload, toPublicUploadUrl, uploadAudio, uploadImage } from '../middleware/upload.js';
import { generateDailyDeclaration } from '../services/aiService.js';
import { getCoupleEntitlements } from '../services/planService.js';

export const coupleRouter = Router();

coupleRouter.get('/platform-branding', async (_req, res) => {
  const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
  res.json(
    settings || {
      siteName: 'Nosso Cantinho',
      tagline: 'Um mundo particular feito para duas pessoas.',
      logoEmoji: '💌',
      primaryBrandColor: '#be123c',
      allowRegistrations: true,
      maintenanceMode: false,
    }
  );
});

coupleRouter.get('/dashboard', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const couple = await prisma.couple.findUnique({
    where: { id: coupleId },
    include: {
      members: {
        select: { id: true, name: true, email: true, partnerSlot: true, avatarUrl: true },
      },
    },
  });

  if (!couple) {
    res.status(404).json({ error: 'Espaço do casal não encontrado.' });
    return;
  }

  const now = new Date();
  const duration = calculateRelationshipDuration(couple.relationshipStartDate, now);
  const dateKey = now.toISOString().slice(0, 10);

  let dailyDeclaration = await prisma.dailyDeclaration.findUnique({
    where: { coupleId_dateKey: { coupleId, dateKey } },
  });

  if (!dailyDeclaration) {
    const generated = await generateDailyDeclaration({
      partner1Name: couple.partner1Nickname || couple.partner1Name,
      partner2Name: couple.partner2Nickname || couple.partner2Name,
      totalDays: duration.totalDays,
      dateKey,
    });
    dailyDeclaration = await prisma.dailyDeclaration.create({
      data: {
        coupleId,
        dateKey,
        title: generated.title,
        message: generated.message,
        mood: generated.mood,
      },
    });
  }

  const [recentLetters, recentPhotos, upcomingDates, timelineCount, entitlements] = await Promise.all([
    prisma.letter.findMany({
      where: { coupleId, status: 'PUBLISHED', surpriseType: 'NONE' },
      orderBy: { createdAt: 'desc' },
      take: 4,
      include: { author: { select: { name: true } } },
    }),
    prisma.photo.findMany({
      where: { coupleId },
      orderBy: { takenAt: 'desc' },
      take: 6,
    }),
    prisma.importantDate.findMany({
      where: { coupleId },
      orderBy: { eventDate: 'asc' },
    }),
    prisma.timelineEvent.count({ where: { coupleId } }),
    getCoupleEntitlements(coupleId),
  ]);

  res.json({
    couple: { ...couple, storageUsedBytes: Number(couple.storageUsedBytes) },
    duration,
    dailyDeclaration,
    recentLetters,
    recentPhotos,
    importantDates: upcomingDates,
    timelineCount,
    entitlements,
  });
});

coupleRouter.get('/space/:slug', optionalAuth, async (req, res) => {
  const slug = String(req.params.slug);
  const couple = await prisma.couple.findUnique({
    where: { slug },
    include: {
      members: { select: { id: true, name: true, partnerSlot: true, avatarUrl: true } },
    },
  });

  if (!couple) {
    res.status(404).json({ error: 'Espaço romântico não encontrado.' });
    return;
  }

  const isMember = req.user?.coupleId === couple.id;
  if (!isMember && !couple.isPublicPreview) {
    res.status(403).json({ error: 'Este cantinho é privado e exclusivo para o casal.' });
    return;
  }

  const [letters, photos, importantDates, timelineEvents] = await Promise.all([
    prisma.letter.findMany({
      where: {
        coupleId: couple.id,
        status: 'PUBLISHED',
        surpriseType: 'NONE',
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { author: { select: { name: true } } },
    }),
    prisma.photo.findMany({
      where: { coupleId: couple.id },
      orderBy: { takenAt: 'desc' },
      take: 12,
    }),
    prisma.importantDate.findMany({
      where: { coupleId: couple.id },
      orderBy: { eventDate: 'asc' },
    }),
    prisma.timelineEvent.findMany({
      where: { coupleId: couple.id },
      orderBy: { eventDate: 'asc' },
    }),
  ]);

  res.json({
    isMember,
    couple: {
      id: couple.id,
      slug: couple.slug,
      partner1Name: couple.partner1Name,
      partner2Name: couple.partner2Name,
      partner1Nickname: couple.partner1Nickname,
      partner2Nickname: couple.partner2Nickname,
      partner1AvatarUrl: couple.partner1AvatarUrl,
      partner2AvatarUrl: couple.partner2AvatarUrl,
      coverPhotoUrl: couple.coverPhotoUrl,
      relationshipStartDate: couple.relationshipStartDate,
      storyDescription: couple.storyDescription,
      romanticQuote: couple.romanticQuote,
      themePreset: couple.themePreset,
      primaryColor: couple.primaryColor,
      secondaryColor: couple.secondaryColor,
      accentColor: couple.accentColor,
      defaultLetterStyle: couple.defaultLetterStyle,
      homeLayout: couple.homeLayout,
      backgroundMusicUrl: couple.backgroundMusicUrl,
      backgroundMusicTitle: couple.backgroundMusicTitle,
    },
    letters,
    photos,
    importantDates,
    timelineEvents,
  });
});

coupleRouter.patch('/settings', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const schema = z.object({
    partner1Name: z.string().min(2).max(80).optional(),
    partner2Name: z.string().min(2).max(80).optional(),
    partner1Nickname: z.string().max(40).nullable().optional(),
    partner2Nickname: z.string().max(40).nullable().optional(),
    relationshipStartDate: z.string().optional(),
    storyDescription: z.string().max(1500).optional(),
    romanticQuote: z.string().max(260).optional(),
    themePreset: z.string().max(40).optional(),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    defaultLetterStyle: z.string().max(40).optional(),
    homeLayout: z.enum(['romantic-hero', 'polaroid-album', 'minimal-editorial']).optional(),
    backgroundMusicTitle: z.string().max(100).nullable().optional(),
    backgroundMusicUrl: z.string().max(400).nullable().optional(),
    isPublicPreview: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Configurações inválidas.' });
    return;
  }

  const entitlements = await getCoupleEntitlements(coupleId);
  const data = parsed.data;

  if (
    !entitlements.allowCustomThemes &&
    (data.primaryColor || data.secondaryColor || data.accentColor || (data.themePreset && data.themePreset !== 'rosa-classico'))
  ) {
    res.status(403).json({
      error: 'Temas exclusivos e cores personalizadas fazem parte do plano Nosso Universo Premium.',
    });
    return;
  }

  if (!entitlements.allowMusic && (data.backgroundMusicUrl || data.backgroundMusicTitle)) {
    res.status(403).json({
      error: 'Música de fundo personalizada faz parte do plano Nosso Universo Premium.',
    });
    return;
  }

  const updateData: Record<string, unknown> = { ...data };
  if (data.relationshipStartDate) {
    const dt = new Date(data.relationshipStartDate);
    if (Number.isNaN(dt.getTime())) {
      res.status(400).json({ error: 'Data inválida.' });
      return;
    }
    updateData.relationshipStartDate = dt;
  }

  const updated = await prisma.couple.update({
    where: { id: coupleId },
    data: updateData,
  });

  res.json({ couple: { ...updated, storageUsedBytes: Number(updated.storageUsedBytes) } });
});

coupleRouter.post(
  '/media/image',
  requireAuth,
  requireCouple,
  uploadImage.single('file'),
  async (req, res) => {
    const coupleId = req.user!.coupleId!;
    const target = req.body.target as 'coverPhoto' | 'partner1Avatar' | 'partner2Avatar';
    if (!req.file) {
      res.status(400).json({ error: 'Nenhum arquivo enviado.' });
      return;
    }
    if (!['coverPhoto', 'partner1Avatar', 'partner2Avatar'].includes(target)) {
      safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(400).json({ error: 'Tipo de imagem inválido.' });
      return;
    }

    const current = await prisma.couple.findUnique({ where: { id: coupleId } });
    if (!current) {
      res.status(404).json({ error: 'Casal não encontrado.' });
      return;
    }

    const newUrl = toPublicUploadUrl(req.file.path);
    const oldUrl =
      target === 'coverPhoto'
        ? current.coverPhotoUrl
        : target === 'partner1Avatar'
        ? current.partner1AvatarUrl
        : current.partner2AvatarUrl;

    safeDeleteUpload(oldUrl);

    const fieldMap = {
      coverPhoto: { coverPhotoUrl: newUrl },
      partner1Avatar: { partner1AvatarUrl: newUrl },
      partner2Avatar: { partner2AvatarUrl: newUrl },
    }[target];

    const updated = await prisma.couple.update({
      where: { id: coupleId },
      data: {
        ...fieldMap,
        storageUsedBytes: { increment: BigInt(req.file.size) },
      },
    });

    res.json({ url: newUrl, couple: { ...updated, storageUsedBytes: Number(updated.storageUsedBytes) } });
  }
);

coupleRouter.post(
  '/media/audio',
  requireAuth,
  requireCouple,
  uploadAudio.single('file'),
  async (req, res) => {
    const coupleId = req.user!.coupleId!;
    const entitlements = await getCoupleEntitlements(coupleId);
    if (!entitlements.allowMusic) {
      if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(403).json({ error: 'Upload de música requer o plano Nosso Universo Premium.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Envie um arquivo de áudio válido.' });
      return;
    }

    const current = await prisma.couple.findUnique({ where: { id: coupleId } });
    if (current?.backgroundMusicUrl) {
      safeDeleteUpload(current.backgroundMusicUrl);
    }

    const newUrl = toPublicUploadUrl(req.file.path);
    const title = (req.body.title as string) || req.file.originalname.replace(/\.[^.]+$/, '');

    const updated = await prisma.couple.update({
      where: { id: coupleId },
      data: {
        backgroundMusicUrl: newUrl,
        backgroundMusicTitle: title,
        storageUsedBytes: { increment: BigInt(req.file.size) },
      },
    });

    res.json({ url: newUrl, title, couple: { ...updated, storageUsedBytes: Number(updated.storageUsedBytes) } });
  }
);

coupleRouter.post('/regenerate-invite', requireAuth, requireCouple, async (req, res) => {
  let inviteCode = generateInviteCode();
  while (await prisma.couple.findUnique({ where: { inviteCode } })) {
    inviteCode = generateInviteCode();
  }
  const updated = await prisma.couple.update({
    where: { id: req.user!.coupleId! },
    data: { inviteCode },
  });
  res.json({ inviteCode: updated.inviteCode });
});

coupleRouter.get('/export', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const couple = await prisma.couple.findUnique({
    where: { id: coupleId },
    include: {
      letters: true,
      albums: true,
      photos: true,
      importantDates: true,
      timelineEvents: true,
    },
  });
  await logSystemEvent({
    category: 'LGPD_EXPORT',
    message: `Exportação de dados solicitada por ${req.user!.email}`,
    userId: req.user!.id,
    coupleId,
  });
  res.json({
    exportedAt: new Date().toISOString(),
    lgpdNotice: 'Cópia integral dos dados pessoais e memórias do seu espaço em Nosso Cantinho.',
    data: couple ? { ...couple, storageUsedBytes: Number(couple.storageUsedBytes) } : null,
  });
});

coupleRouter.delete('/account', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const couple = await prisma.couple.findUnique({
    where: { id: coupleId },
    include: { photos: true, letters: true, timelineEvents: true },
  });
  if (couple) {
    safeDeleteUpload(couple.coverPhotoUrl);
    safeDeleteUpload(couple.partner1AvatarUrl);
    safeDeleteUpload(couple.partner2AvatarUrl);
    safeDeleteUpload(couple.backgroundMusicUrl);
    couple.photos.forEach((p) => safeDeleteUpload(p.imageUrl));
    couple.letters.forEach((l) => safeDeleteUpload(l.photoUrl));
    couple.timelineEvents.forEach((t) => safeDeleteUpload(t.photoUrl));
  }

  await prisma.$transaction([
    prisma.user.deleteMany({ where: { coupleId } }),
    prisma.couple.delete({ where: { id: coupleId } }),
  ]);

  await logSystemEvent({
    category: 'LGPD_DELETE',
    message: `Espaço do casal removido definitivamente por ${req.user!.email}`,
  });

  res.json({ message: 'Conta e espaço do casal excluídos definitivamente conforme a LGPD.' });
});
