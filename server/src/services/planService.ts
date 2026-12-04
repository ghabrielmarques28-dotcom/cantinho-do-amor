import { PlanCode } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

export interface CoupleEntitlements {
  planCode: PlanCode;
  planName: string;
  maxPhotos: number;
  maxStorageBytes: number;
  maxAiLettersMonth: number;
  allowAi: boolean;
  allowScheduledLetters: boolean;
  allowCustomThemes: boolean;
  allowMusic: boolean;
  allowFullTimeline: boolean;
  photosCount: number;
  storageUsedBytes: number;
  aiLettersUsedMonth: number;
}

export function currentMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export async function getCoupleEntitlements(coupleId: string): Promise<CoupleEntitlements> {
  const [couple, photosCount, freePlan] = await Promise.all([
    prisma.couple.findUnique({
      where: { id: coupleId },
      include: {
        subscription: {
          include: { plan: true },
        },
      },
    }),
    prisma.photo.count({ where: { coupleId } }),
    prisma.plan.findUnique({ where: { code: PlanCode.FREE } }),
  ]);

  if (!couple) {
    throw new Error('Casal não encontrado');
  }

  const activePlan =
    couple.subscription && couple.subscription.status === 'ACTIVE'
      ? couple.subscription.plan
      : freePlan;

  const monthKey = currentMonthKey();
  const aiLettersUsedMonth = couple.aiUsageMonthKey === monthKey ? couple.aiLettersUsedMonth : 0;

  return {
    planCode: activePlan?.code ?? PlanCode.FREE,
    planName: activePlan?.name ?? 'Cantinho Essencial',
    maxPhotos: activePlan?.maxPhotos ?? 30,
    maxStorageBytes: (activePlan?.maxStorageMb ?? 100) * 1024 * 1024,
    maxAiLettersMonth: activePlan?.maxAiLettersMonth ?? 3,
    allowAi: activePlan?.allowAi ?? true,
    allowScheduledLetters: activePlan?.allowScheduledLetters ?? true,
    allowCustomThemes: activePlan?.allowCustomThemes ?? false,
    allowMusic: activePlan?.allowMusic ?? false,
    allowFullTimeline: activePlan?.allowFullTimeline ?? true,
    photosCount,
    storageUsedBytes: Number(couple.storageUsedBytes),
    aiLettersUsedMonth,
  };
}

export async function incrementAiUsage(coupleId: string): Promise<void> {
  const monthKey = currentMonthKey();
  const couple = await prisma.couple.findUnique({
    where: { id: coupleId },
    select: { aiUsageMonthKey: true, aiLettersUsedMonth: true },
  });
  if (!couple) return;

  const nextCount = couple.aiUsageMonthKey === monthKey ? couple.aiLettersUsedMonth + 1 : 1;
  await prisma.couple.update({
    where: { id: coupleId },
    data: {
      aiUsageMonthKey: monthKey,
      aiLettersUsedMonth: nextCount,
    },
  });
}
