import { Router } from 'express';
import { z } from 'zod';
import { LetterStatus, SurpriseType } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';
import { safeDeleteUpload, toPublicUploadUrl, uploadImage } from '../middleware/upload.js';
import { getCoupleEntitlements } from '../services/planService.js';

export const letterRouter = Router();
letterRouter.use(requireAuth, requireCouple);

function serializeLetter(letter: {
  id: string;
  coupleId: string;
  authorId: string;
  title: string;
  content: string;
  category: string;
  paperStyle: string;
  letterDate: Date;
  status: LetterStatus;
  isFavorite: boolean;
  generatedByAi: boolean;
  photoUrl: string | null;
  unlockAt: Date | null;
  surpriseType: SurpriseType;
  surprisePrompt: string | null;
  openedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author?: { id: string; name: string; avatarUrl: string | null };
}) {
  const now = Date.now();
  const isLocked = Boolean(letter.unlockAt && letter.unlockAt.getTime() > now);
  return {
    ...letter,
    isLocked,
    content: isLocked ? '' : letter.content,
  };
}

letterRouter.get('/', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const { category, status, favorite, surpriseOnly, search } = req.query;

  const where: Record<string, unknown> = { coupleId };
  if (typeof category === 'string' && category && category !== 'Todas') {
    where.category = category;
  }
  if (typeof status === 'string' && status && status !== 'ALL') {
    where.status = status as LetterStatus;
  }
  if (favorite === 'true') {
    where.isFavorite = true;
  }
  if (surpriseOnly === 'true') {
    where.surpriseType = { not: SurpriseType.NONE };
  }
  if (typeof search === 'string' && search.trim()) {
    where.OR = [
      { title: { contains: search.trim(), mode: 'insensitive' } },
      { content: { contains: search.trim(), mode: 'insensitive' } },
    ];
  }

  const letters = await prisma.letter.findMany({
    where,
    orderBy: [{ letterDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  res.json({ letters: letters.map(serializeLetter) });
});

letterRouter.post('/', uploadImage.single('photo'), async (req, res) => {
  try {
    const coupleId = req.user!.coupleId!;
    const schema = z.object({
      title: z.string().min(2, 'Dê um título à sua carta').max(140),
      content: z.string().min(5, 'Escreva o conteúdo da carta').max(20000),
      category: z.string().min(2).max(80),
      paperStyle: z.string().default('classic-parchment'),
      letterDate: z.string().optional(),
      status: z.nativeEnum(LetterStatus).default(LetterStatus.PUBLISHED),
      isFavorite: z.union([z.boolean(), z.string()]).optional(),
      generatedByAi: z.union([z.boolean(), z.string()]).optional(),
      aiMetadataJson: z.string().optional(),
      unlockAt: z.string().optional().nullable(),
      surpriseType: z.nativeEnum(SurpriseType).default(SurpriseType.NONE),
      surprisePrompt: z.string().max(160).optional().nullable(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const data = parsed.data;
    const entitlements = await getCoupleEntitlements(coupleId);
    if (
      (data.status === LetterStatus.SCHEDULED || data.surpriseType === SurpriseType.TIME_CAPSULE) &&
      !entitlements.allowScheduledLetters
    ) {
      if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(403).json({ error: 'Cartas programadas exigem o plano Nosso Universo Premium.' });
      return;
    }

    const photoUrl = req.file ? toPublicUploadUrl(req.file.path) : null;
    const unlockDate = data.unlockAt ? new Date(data.unlockAt) : null;

    const created = await prisma.$transaction(async (tx) => {
      const letter = await tx.letter.create({
        data: {
          coupleId,
          authorId: req.user!.id,
          title: data.title.trim(),
          content: data.content.trim(),
          category: data.category,
          paperStyle: data.paperStyle,
          letterDate: data.letterDate ? new Date(data.letterDate) : new Date(),
          status: unlockDate && unlockDate.getTime() > Date.now() ? LetterStatus.SCHEDULED : data.status,
          isFavorite: data.isFavorite === true || data.isFavorite === 'true',
          generatedByAi: data.generatedByAi === true || data.generatedByAi === 'true',
          aiMetadataJson: data.aiMetadataJson,
          photoUrl,
          unlockAt: unlockDate,
          surpriseType: data.surpriseType,
          surprisePrompt: data.surprisePrompt || null,
        },
        include: {
          author: { select: { id: true, name: true, avatarUrl: true } },
        },
      });

      if (req.file) {
        await tx.couple.update({
          where: { id: coupleId },
          data: { storageUsedBytes: { increment: BigInt(req.file.size) } },
        });
      }

      return letter;
    });

    res.status(201).json({ letter: serializeLetter(created) });
  } catch (err) {
    console.error('[CreateLetterError]', err);
    res.status(500).json({ error: 'Erro ao salvar a carta.' });
  }
});

letterRouter.patch('/:id', uploadImage.single('photo'), async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const existing = await prisma.letter.findFirst({
    where: { id: String(req.params.id), coupleId },
  });

  if (!existing) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(404).json({ error: 'Carta não encontrada.' });
    return;
  }

  const schema = z.object({
    title: z.string().min(2).max(140).optional(),
    content: z.string().min(5).max(20000).optional(),
    category: z.string().min(2).max(80).optional(),
    paperStyle: z.string().optional(),
    letterDate: z.string().optional(),
    status: z.nativeEnum(LetterStatus).optional(),
    isFavorite: z.union([z.boolean(), z.string()]).optional(),
    unlockAt: z.string().nullable().optional(),
    surpriseType: z.nativeEnum(SurpriseType).optional(),
    surprisePrompt: z.string().max(160).nullable().optional(),
    markOpened: z.union([z.boolean(), z.string()]).optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const data = parsed.data;
  const isLocked = Boolean(existing.unlockAt && existing.unlockAt.getTime() > Date.now());
  if (isLocked && (data.markOpened === true || data.markOpened === 'true')) {
    res.status(403).json({ error: 'Esta cápsula ainda está selada até a data programada.' });
    return;
  }

  let photoUrl = existing.photoUrl;
  if (req.file) {
    safeDeleteUpload(existing.photoUrl);
    photoUrl = toPublicUploadUrl(req.file.path);
  }

  const updated = await prisma.letter.update({
    where: { id: existing.id },
    data: {
      ...(data.title ? { title: data.title.trim() } : {}),
      ...(data.content ? { content: data.content.trim() } : {}),
      ...(data.category ? { category: data.category } : {}),
      ...(data.paperStyle ? { paperStyle: data.paperStyle } : {}),
      ...(data.letterDate ? { letterDate: new Date(data.letterDate) } : {}),
      ...(data.status ? { status: data.status } : {}),
      ...(data.isFavorite !== undefined
        ? { isFavorite: data.isFavorite === true || data.isFavorite === 'true' }
        : {}),
      ...(data.unlockAt !== undefined ? { unlockAt: data.unlockAt ? new Date(data.unlockAt) : null } : {}),
      ...(data.surpriseType ? { surpriseType: data.surpriseType } : {}),
      ...(data.surprisePrompt !== undefined ? { surprisePrompt: data.surprisePrompt } : {}),
      ...(data.markOpened === true || data.markOpened === 'true' ? { openedAt: new Date() } : {}),
      photoUrl,
    },
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  res.json({ letter: serializeLetter(updated) });
});

letterRouter.delete('/:id', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const existing = await prisma.letter.findFirst({
    where: { id: String(req.params.id), coupleId },
  });
  if (!existing) {
    res.status(404).json({ error: 'Carta não encontrada.' });
    return;
  }

  safeDeleteUpload(existing.photoUrl);
  await prisma.letter.delete({ where: { id: existing.id } });
  res.json({ message: 'Carta removida com sucesso.' });
});
