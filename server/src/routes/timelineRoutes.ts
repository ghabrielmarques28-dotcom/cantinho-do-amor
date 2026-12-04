import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';
import { safeDeleteUpload, toPublicUploadUrl, uploadImage } from '../middleware/upload.js';

export const timelineRouter = Router();
timelineRouter.use(requireAuth, requireCouple);

timelineRouter.get('/', async (req, res) => {
  const events = await prisma.timelineEvent.findMany({
    where: { coupleId: req.user!.coupleId! },
    orderBy: { eventDate: 'asc' },
  });
  res.json({ events });
});

timelineRouter.post('/', uploadImage.single('photo'), async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const schema = z.object({
    title: z.string().min(2, 'Informe o título do momento').max(120),
    eventDate: z.string().min(4),
    description: z.string().min(4, 'Conte como foi este momento').max(2000),
    shortMessage: z.string().max(160).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const dt = new Date(parsed.data.eventDate);
  if (Number.isNaN(dt.getTime())) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(400).json({ error: 'Data inválida.' });
    return;
  }

  const photoUrl = req.file ? toPublicUploadUrl(req.file.path) : null;

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.timelineEvent.create({
      data: {
        coupleId,
        title: parsed.data.title.trim(),
        eventDate: dt,
        description: parsed.data.description.trim(),
        shortMessage: parsed.data.shortMessage?.trim() || null,
        photoUrl,
      },
    });
    if (req.file) {
      await tx.couple.update({
        where: { id: coupleId },
        data: { storageUsedBytes: { increment: BigInt(req.file.size) } },
      });
    }
    return created;
  });

  res.status(201).json({ event });
});

timelineRouter.patch('/:id', uploadImage.single('photo'), async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const existing = await prisma.timelineEvent.findFirst({
    where: { id: String(req.params.id), coupleId },
  });
  if (!existing) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(404).json({ error: 'Momento não encontrado.' });
    return;
  }

  const schema = z.object({
    title: z.string().min(2).max(120).optional(),
    eventDate: z.string().optional(),
    description: z.string().min(4).max(2000).optional(),
    shortMessage: z.string().max(160).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) safeDeleteUpload(toPublicUploadUrl(req.file.path));
    res.status(400).json({ error: 'Dados inválidos.' });
    return;
  }

  let photoUrl = existing.photoUrl;
  if (req.file) {
    safeDeleteUpload(existing.photoUrl);
    photoUrl = toPublicUploadUrl(req.file.path);
  }

  const updated = await prisma.timelineEvent.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.title ? { title: parsed.data.title.trim() } : {}),
      ...(parsed.data.eventDate ? { eventDate: new Date(parsed.data.eventDate) } : {}),
      ...(parsed.data.description ? { description: parsed.data.description.trim() } : {}),
      ...(parsed.data.shortMessage !== undefined ? { shortMessage: parsed.data.shortMessage } : {}),
      photoUrl,
    },
  });

  res.json({ event: updated });
});

timelineRouter.delete('/:id', async (req, res) => {
  const existing = await prisma.timelineEvent.findFirst({
    where: { id: String(req.params.id), coupleId: req.user!.coupleId! },
  });
  if (!existing) {
    res.status(404).json({ error: 'Momento não encontrado.' });
    return;
  }
  safeDeleteUpload(existing.photoUrl);
  await prisma.timelineEvent.delete({ where: { id: existing.id } });
  res.json({ message: 'Momento removido da linha do tempo.' });
});
