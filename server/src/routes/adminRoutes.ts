import { Router } from 'express';
import { z } from 'zod';
import { PlanCode, SubscriptionStatus } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { logSystemEvent } from '../lib/logger.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', async (_req, res) => {
  const [
    totalUsers,
    totalCouples,
    totalLetters,
    totalPhotos,
    totalTimelineEvents,
    subscriptions,
    storageAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.couple.count(),
    prisma.letter.count(),
    prisma.photo.count(),
    prisma.timelineEvent.count(),
    prisma.subscription.findMany({ include: { plan: true } }),
    prisma.couple.aggregate({ _sum: { storageUsedBytes: true } }),
    prisma.systemLog.findMany({ orderBy: { createdAt: 'desc' }, take: 15 }),
  ]);

  const activePremium = subscriptions.filter(
    (s) => s.status === 'ACTIVE' && s.plan.code === PlanCode.PREMIUM
  );
  const estimatedMrrCents = activePremium.reduce((sum, s) => {
    const monthly =
      s.billingCycle === 'yearly'
        ? Math.round(s.plan.priceYearlyCents / 12)
        : s.plan.priceMonthlyCents;
    return sum + monthly;
  }, 0);

  res.json({
    stats: {
      totalUsers,
      totalCouples,
      totalLetters,
      totalPhotos,
      totalTimelineEvents,
      activePremiumCount: activePremium.length,
      estimatedMrrCents,
      totalStorageBytes: Number(storageAgg._sum.storageUsedBytes || 0),
    },
    recentLogs,
  });
});

adminRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      partnerSlot: true,
      lastLoginAt: true,
      createdAt: true,
      couple: { select: { id: true, slug: true, partner1Name: true, partner2Name: true } },
    },
  });
  res.json({ users });
});

adminRouter.get('/couples', async (_req, res) => {
  const couples = await prisma.couple.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      members: { select: { id: true, name: true, email: true } },
      subscription: { include: { plan: true } },
      _count: { select: { letters: true, photos: true, timelineEvents: true, importantDates: true } },
    },
  });

  res.json({
    couples: couples.map((c) => ({
      ...c,
      storageUsedBytes: Number(c.storageUsedBytes),
    })),
  });
});

adminRouter.get('/plans', async (_req, res) => {
  const plans = await prisma.plan.findMany({ orderBy: { priceMonthlyCents: 'asc' } });
  res.json({ plans });
});

adminRouter.patch('/plans/:id', async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80).optional(),
    description: z.string().max(400).optional(),
    priceMonthlyCents: z.number().int().min(0).optional(),
    priceYearlyCents: z.number().int().min(0).optional(),
    maxPhotos: z.number().int().min(1).optional(),
    maxStorageMb: z.number().int().min(10).optional(),
    maxAiLettersMonth: z.number().int().min(0).optional(),
    allowAi: z.boolean().optional(),
    allowScheduledLetters: z.boolean().optional(),
    allowCustomThemes: z.boolean().optional(),
    allowMusic: z.boolean().optional(),
    allowFullTimeline: z.boolean().optional(),
    isActive: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dados do plano inválidos.' });
    return;
  }

  const updated = await prisma.plan.update({
    where: { id: req.params.id },
    data: parsed.data,
  });

  await logSystemEvent({
    category: 'ADMIN_PLAN_UPDATED',
    message: `Plano ${updated.name} atualizado pelo administrador`,
    userId: req.user!.id,
  });

  res.json({ plan: updated });
});

adminRouter.patch('/couples/:coupleId/subscription', async (req, res) => {
  const schema = z.object({
    planCode: z.nativeEnum(PlanCode),
    status: z.nativeEnum(SubscriptionStatus).default(SubscriptionStatus.ACTIVE),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Assinatura inválida.' });
    return;
  }

  const plan = await prisma.plan.findUnique({ where: { code: parsed.data.planCode } });
  if (!plan) {
    res.status(404).json({ error: 'Plano não encontrado.' });
    return;
  }

  const subscription = await prisma.subscription.upsert({
    where: { coupleId: req.params.coupleId },
    update: { planId: plan.id, status: parsed.data.status, provider: 'ADMIN_GRANT' },
    create: {
      coupleId: req.params.coupleId,
      planId: plan.id,
      status: parsed.data.status,
      provider: 'ADMIN_GRANT',
    },
    include: { plan: true },
  });

  await logSystemEvent({
    category: 'ADMIN_SUBSCRIPTION_UPDATED',
    message: `Assinatura alterada para ${plan.code} (${parsed.data.status})`,
    userId: req.user!.id,
    coupleId: req.params.coupleId,
  });

  res.json({ subscription });
});

adminRouter.get('/settings', async (_req, res) => {
  const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
  res.json({ settings });
});

adminRouter.patch('/settings', async (req, res) => {
  const schema = z.object({
    siteName: z.string().min(2).max(80).optional(),
    tagline: z.string().max(200).optional(),
    logoEmoji: z.string().max(8).optional(),
    primaryBrandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    allowRegistrations: z.boolean().optional(),
    maintenanceMode: z.boolean().optional(),
    defaultMaxStorageMb: z.number().int().min(10).optional(),
    featureFlagsJson: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Configurações gerais inválidas.' });
    return;
  }

  const settings = await prisma.platformSettings.upsert({
    where: { id: 'singleton' },
    update: parsed.data,
    create: { id: 'singleton', ...parsed.data },
  });

  await logSystemEvent({
    category: 'ADMIN_SETTINGS_UPDATED',
    message: `Identidade/configurações da plataforma atualizadas (${settings.siteName})`,
    userId: req.user!.id,
  });

  res.json({ settings });
});

adminRouter.get('/logs', async (req, res) => {
  const { level } = req.query;
  const logs = await prisma.systemLog.findMany({
    where: typeof level === 'string' && level !== 'ALL' ? { level: level as 'INFO' | 'WARN' | 'ERROR' } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ logs });
});
