import { Router } from 'express';
import { z } from 'zod';
import { PlanCode } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { logSystemEvent } from '../lib/logger.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';
import { createCheckoutSession } from '../services/paymentService.js';
import { getCoupleEntitlements } from '../services/planService.js';

export const billingRouter = Router();

billingRouter.get('/plans', async (_req, res) => {
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { priceMonthlyCents: 'asc' },
  });
  res.json({ plans });
});

billingRouter.post('/checkout', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const schema = z.object({
    planCode: z.nativeEnum(PlanCode).default(PlanCode.PREMIUM),
    billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
    provider: z.enum(['PIX', 'MERCADOPAGO']).default('PIX'),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Parâmetros de assinatura inválidos.' });
    return;
  }

  const plan = await prisma.plan.findUnique({ where: { code: parsed.data.planCode } });
  if (!plan) {
    res.status(404).json({ error: 'Plano não encontrado.' });
    return;
  }

  const amountCents =
    parsed.data.billingCycle === 'yearly' ? plan.priceYearlyCents : plan.priceMonthlyCents;

  if (amountCents === 0) {
    await prisma.subscription.upsert({
      where: { coupleId },
      update: { planId: plan.id, status: 'ACTIVE', provider: 'FREE', billingCycle: 'monthly' },
      create: { coupleId, planId: plan.id, status: 'ACTIVE', provider: 'FREE', billingCycle: 'monthly' },
    });
    const entitlements = await getCoupleEntitlements(coupleId);
    res.json({ activated: true, entitlements });
    return;
  }

  const session = await createCheckoutSession({
    coupleId,
    planName: plan.name,
    amountCents,
    provider: parsed.data.provider,
    payerEmail: req.user!.email,
  });

  await prisma.subscription.upsert({
    where: { coupleId },
    update: {
      externalId: session.externalId,
      pixCopyPaste: session.pixCopyPaste,
      provider: parsed.data.provider,
      billingCycle: parsed.data.billingCycle,
    },
    create: {
      coupleId,
      planId: plan.id,
      status: 'PENDING',
      externalId: session.externalId,
      pixCopyPaste: session.pixCopyPaste,
      provider: parsed.data.provider,
      billingCycle: parsed.data.billingCycle,
    },
  });

  await logSystemEvent({
    category: 'BILLING_CHECKOUT',
    message: `Checkout ${parsed.data.provider} iniciado (${plan.name}, ${parsed.data.billingCycle})`,
    userId: req.user!.id,
    coupleId,
  });

  res.json({ checkout: session });
});

billingRouter.post('/confirm-sandbox', requireAuth, requireCouple, async (req, res) => {
  const coupleId = req.user!.coupleId!;
  const schema = z.object({
    externalId: z.string().min(4),
    billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Identificador de transação inválido.' });
    return;
  }

  const premiumPlan = await prisma.plan.findUnique({ where: { code: PlanCode.PREMIUM } });
  if (!premiumPlan) {
    res.status(404).json({ error: 'Plano Premium não configurado.' });
    return;
  }

  const days = parsed.data.billingCycle === 'yearly' ? 365 : 30;
  const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  await prisma.subscription.upsert({
    where: { coupleId },
    update: {
      planId: premiumPlan.id,
      status: 'ACTIVE',
      externalId: parsed.data.externalId,
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
    },
    create: {
      coupleId,
      planId: premiumPlan.id,
      status: 'ACTIVE',
      provider: 'PIX',
      externalId: parsed.data.externalId,
      billingCycle: parsed.data.billingCycle,
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
    },
  });

  await logSystemEvent({
    category: 'BILLING_ACTIVATED',
    message: `Assinatura Premium ativada para o casal ${coupleId}`,
    userId: req.user!.id,
    coupleId,
  });

  const entitlements = await getCoupleEntitlements(coupleId);
  res.json({ activated: true, entitlements });
});

billingRouter.post('/webhook/mercadopago', async (req, res) => {
  // Estrutura pronta para webhooks IPN do Mercado Pago
  const event = req.body as { type?: string; data?: { id?: string } };
  await logSystemEvent({
    category: 'MERCADOPAGO_WEBHOOK',
    message: `Webhook recebido: ${event.type || 'unknown'}`,
    meta: event as Record<string, unknown>,
  });
  res.status(200).json({ received: true });
});
