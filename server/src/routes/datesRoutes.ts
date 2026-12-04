import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';

export const datesRouter = Router();
datesRouter.use(requireAuth, requireCouple);

datesRouter.get('/', async (req, res) => {
  const dates = await prisma.importantDate.findMany({
    where: { coupleId: req.user!.coupleId! },
    orderBy: { eventDate: 'asc' },
  });
  res.json({ dates });
});

datesRouter.post('/', async (req, res) => {
  const schema = z.object({
    title: z.string().min(2, 'Informe o nome da data').max(100),
    dateType: z.string().min(2).max(60),
    eventDate: z.string().min(4),
    isRecurring: z.boolean().default(true),
    notes: z.string().max(400).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const dt = new Date(parsed.data.eventDate);
  if (Number.isNaN(dt.getTime())) {
    res.status(400).json({ error: 'Data inválida.' });
    return;
  }

  const created = await prisma.importantDate.create({
    data: {
      coupleId: req.user!.coupleId!,
      title: parsed.data.title.trim(),
      dateType: parsed.data.dateType,
      eventDate: dt,
      isRecurring: parsed.data.isRecurring,
      notes: parsed.data.notes?.trim() || null,
    },
  });

  res.status(201).json({ date: created });
});

datesRouter.patch('/:id', async (req, res) => {
  const existing = await prisma.importantDate.findFirst({
    where: { id: req.params.id, coupleId: req.user!.coupleId! },
  });
  if (!existing) {
    res.status(404).json({ error: 'Data importante não encontrada.' });
    return;
  }

  const schema = z.object({
    title: z.string().min(2).max(100).optional(),
    dateType: z.string().min(2).max(60).optional(),
    eventDate: z.string().optional(),
    isRecurring: z.boolean().optional(),
    notes: z.string().max(400).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dados inválidos.' });
    return;
  }

  const updated = await prisma.importantDate.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.title ? { title: parsed.data.title.trim() } : {}),
      ...(parsed.data.dateType ? { dateType: parsed.data.dateType } : {}),
      ...(parsed.data.eventDate ? { eventDate: new Date(parsed.data.eventDate) } : {}),
      ...(parsed.data.isRecurring !== undefined ? { isRecurring: parsed.data.isRecurring } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    },
  });

  res.json({ date: updated });
});

datesRouter.delete('/:id', async (req, res) => {
  const existing = await prisma.importantDate.findFirst({
    where: { id: req.params.id, coupleId: req.user!.coupleId! },
  });
  if (!existing) {
    res.status(404).json({ error: 'Data importante não encontrada.' });
    return;
  }
  await prisma.importantDate.delete({ where: { id: existing.id } });
  res.json({ message: 'Data removida com sucesso.' });
});
