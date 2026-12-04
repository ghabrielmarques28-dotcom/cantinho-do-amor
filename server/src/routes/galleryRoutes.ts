import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';
import { safeDeleteUpload, toPublicUploadUrl, uploadImage } from '../middleware/upload.js';
import { getCoupleEntitlements } from '../services/planService.js';

export const galleryRouter = Router();
galleryRouter.use(requireAuth, requireCouple);

galleryRouter.get('/', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const { albumId, favorite } = req.query;

  const photoWhere: Record<string, unknown> = { coupleId };
  if (typeof albumId === 'string' && albumId && albumId !== 'all') {
    photoWhere.albumId = albumId;
  }
  if (favorite === 'true') {
    photoWhere.isFavorite = true;
  }

  const [albums, photos, entitlements] = await Promise.all([
    prisma.album.findMany({
      where: { coupleId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { photos: true } } },
    }),
    prisma.photo.findMany({
      where: photoWhere,
      orderBy: { takenAt: 'desc' },
      include: {
        album: { select: { id: true, title: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
    }),
    getCoupleEntitlements(coupleId),
  ]);

  res.json({ albums, photos, entitlements });
});

galleryRouter.post('/albums', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const schema = z.object({
    title: z.string().min(2, 'Informe o nome do álbum').max(80),
    description: z.string().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const album = await prisma.album.create({
    data: {
      coupleId,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
    },
    include: { _count: { select: { photos: true } } },
  });

  res.status(201).json({ album });
});

galleryRouter.delete('/albums/:id', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const album = await prisma.album.findFirst({ where: { id: req.params.id, coupleId } });
  if (!album) {
    res.status(404).json({ error: 'Álbum não encontrado.' });
    return;
  }
  await prisma.album.delete({ where: { id: album.id } });
  res.json({ message: 'Álbum removido (suas fotos foram mantidas na galeria).' });
});

galleryRouter.post('/photos', uploadImage.single('photo'), async (req, res) => {
  try {
    const coupleId = req.user!.coupleId!;
    if (!req.file) {
      res.status(400).json({ error: 'Selecione uma imagem para enviar.' });
      return;
    }

    const entitlements = await getCoupleEntitlements(coupleId);
    if (entitlements.photosCount >= entitlements.maxPhotos) {
      safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(403).json({
        error: `Limite de ${entitlements.maxPhotos} fotos do plano ${entitlements.planName} atingido.`,
      });
      return;
    }
    if (entitlements.storageUsedBytes + req.file.size > entitlements.maxStorageBytes) {
      safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(403).json({
        error: 'Espaço de armazenamento do plano atingido. Faça upgrade para ampliar sua galeria.',
      });
      return;
    }

    const schema = z.object({
      caption: z.string().max(400).optional(),
      takenAt: z.string().optional(),
      albumId: z.string().optional().nullable(),
      isFavorite: z.union([z.boolean(), z.string()]).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      safeDeleteUpload(toPublicUploadUrl(req.file.path));
      res.status(400).json({ error: 'Dados da foto inválidos.' });
      return;
    }

    let validAlbumId: string | null = null;
    if (parsed.data.albumId) {
      const album = await prisma.album.findFirst({
        where: { id: parsed.data.albumId, coupleId },
      });
      if (album) validAlbumId = album.id;
    }

    const imageUrl = toPublicUploadUrl(req.file.path);
    const takenAt = parsed.data.takenAt ? new Date(parsed.data.takenAt) : new Date();

    const photo = await prisma.$transaction(async (tx) => {
      const created = await tx.photo.create({
        data: {
          coupleId,
          albumId: validAlbumId,
          uploadedById: req.user!.id,
          imageUrl,
          caption: parsed.data.caption?.trim() || null,
          takenAt: Number.isNaN(takenAt.getTime()) ? new Date() : takenAt,
          isFavorite: parsed.data.isFavorite === true || parsed.data.isFavorite === 'true',
          fileSizeBytes: req.file!.size,
        },
        include: {
          album: { select: { id: true, title: true } },
          uploadedBy: { select: { id: true, name: true } },
        },
      });

      await tx.couple.update({
        where: { id: coupleId },
        data: { storageUsedBytes: { increment: BigInt(req.file!.size) } },
      });

      return created;
    });

    res.status(201).json({ photo });
  } catch (err) {
    console.error('[UploadPhotoError]', err);
    res.status(500).json({ error: 'Erro ao salvar a fotografia.' });
  }
});

galleryRouter.patch('/photos/:id', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const existing = await prisma.photo.findFirst({ where: { id: req.params.id, coupleId } });
  if (!existing) {
    res.status(404).json({ error: 'Foto não encontrada.' });
    return;
  }

  const schema = z.object({
    caption: z.string().max(400).nullable().optional(),
    takenAt: z.string().optional(),
    albumId: z.string().nullable().optional(),
    isFavorite: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dados inválidos.' });
    return;
  }

  let albumId = existing.albumId;
  if (parsed.data.albumId !== undefined) {
    if (parsed.data.albumId === null || parsed.data.albumId === '') {
      albumId = null;
    } else {
      const album = await prisma.album.findFirst({
        where: { id: parsed.data.albumId, coupleId },
      });
      albumId = album ? album.id : null;
    }
  }

  const updated = await prisma.photo.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.caption !== undefined ? { caption: parsed.data.caption } : {}),
      ...(parsed.data.takenAt ? { takenAt: new Date(parsed.data.takenAt) } : {}),
      ...(parsed.data.isFavorite !== undefined ? { isFavorite: parsed.data.isFavorite } : {}),
      albumId,
    },
    include: {
      album: { select: { id: true, title: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
  });

  res.json({ photo: updated });
});

galleryRouter.delete('/photos/:id', async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const existing = await prisma.photo.findFirst({ where: { id: req.params.id, coupleId } });
  if (!existing) {
    res.status(404).json({ error: 'Foto não encontrada.' });
    return;
  }

  safeDeleteUpload(existing.imageUrl);

  await prisma.$transaction([
    prisma.photo.delete({ where: { id: existing.id } }),
    prisma.couple.update({
      where: { id: coupleId },
      data: {
        storageUsedBytes: {
          decrement: BigInt(existing.fileSizeBytes),
        },
      },
    }),
  ]);

  res.json({ message: 'Foto removida da galeria.' });
});
