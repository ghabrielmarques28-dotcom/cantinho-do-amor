import { LogLevel } from '@prisma/client';
import { prisma } from './prisma.js';

export async function logSystemEvent(params: {
  level?: LogLevel;
  category: string;
  message: string;
  meta?: Record<string, unknown>;
  userId?: string;
  coupleId?: string;
}) {
  const level = params.level ?? LogLevel.INFO;
  try {
    await prisma.systemLog.create({
      data: {
        level,
        category: params.category,
        message: params.message,
        metaJson: params.meta ? JSON.stringify(params.meta) : null,
        userId: params.userId,
        coupleId: params.coupleId,
      },
    });
  } catch (err) {
    console.error('[LoggerFallback]', level, params.category, params.message, err);
  }
}
