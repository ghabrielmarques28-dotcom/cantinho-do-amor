import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { calculateRelationshipDuration } from '../lib/relationship.js';
import { logSystemEvent } from '../lib/logger.js';
import { requireAuth, requireCouple } from '../middleware/auth.js';
import {
  generatePersonalizedLetter,
  refinePersonalizedLetter,
  RefineAction,
} from '../services/aiService.js';
import { getCoupleEntitlements, incrementAiUsage } from '../services/planService.js';

export const aiRouter = Router();
aiRouter.use(requireAuth, requireCouple);

aiRouter.post('/generate-letter', async (req, res) => {
  try {
    const coupleId = req.user!.coupleId!;
    const entitlements = await getCoupleEntitlements(coupleId);

    if (!entitlements.allowAi) {
      res.status(403).json({
        error: 'Cartas com Inteligência Artificial não estão habilitadas no seu plano atual.',
      });
      return;
    }

    if (entitlements.aiLettersUsedMonth >= entitlements.maxAiLettersMonth) {
      res.status(403).json({
        error: `Você atingiu o limite de ${entitlements.maxAiLettersMonth} cartas com IA neste mês. Faça upgrade para o Nosso Universo Premium para continuar.`,
      });
      return;
    }

    const schema = z.object({
      recipientName: z.string().min(1, 'Informe o nome de quem receberá a carta').max(80),
      durationText: z.string().max(120).optional(),
      occasion: z.string().min(2, 'Informe a ocasião').max(120),
      feelings: z.string().min(2, 'Conte como está se sentindo').max(400),
      messageGoal: z.string().min(2, 'Diga o que gostaria de transmitir').max(500),
      specialMemory: z.string().max(500).optional(),
      length: z.enum(['short', 'medium', 'long']).default('medium'),
      tone: z.enum(['romântico', 'emocionante', 'profundo', 'divertido', 'apaixonado']).default('romântico'),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Preencha todos os campos da IA.' });
      return;
    }

    const couple = await prisma.couple.findUnique({ where: { id: coupleId } });
    if (!couple) {
      res.status(404).json({ error: 'Casal não encontrado.' });
      return;
    }

    const duration = calculateRelationshipDuration(couple.relationshipStartDate);
    const data = parsed.data;

    const result = await generatePersonalizedLetter({
      recipientName: data.recipientName,
      senderName: req.user!.name,
      durationText: data.durationText || duration.humanSummary,
      occasion: data.occasion,
      feelings: data.feelings,
      messageGoal: data.messageGoal,
      specialMemory: data.specialMemory,
      length: data.length,
      tone: data.tone,
      coupleStory: couple.storyDescription,
      variationSeed: Date.now() % 10000,
    });

    await incrementAiUsage(coupleId);
    await logSystemEvent({
      category: 'AI_LETTER_GENERATED',
      message: `Carta personalizada gerada via ${result.provider}`,
      userId: req.user!.id,
      coupleId,
    });

    const updatedEntitlements = await getCoupleEntitlements(coupleId);

    res.json({
      title: result.title,
      content: result.content,
      provider: result.provider,
      entitlements: updatedEntitlements,
    });
  } catch (err) {
    console.error('[AIGenerateError]', err);
    res.status(500).json({ error: 'Erro ao gerar carta personalizada.' });
  }
});

aiRouter.post('/refine-letter', async (req, res) => {
  try {
    const coupleId = req.user!.coupleId!;
    const schema = z.object({
      currentTitle: z.string().min(1),
      currentContent: z.string().min(5),
      action: z.enum([
        'regenerate',
        'more_emotional',
        'more_romantic',
        'longer',
        'shorter',
        'more_natural',
      ]),
      context: z
        .object({
          recipientName: z.string().optional(),
          durationText: z.string().optional(),
          occasion: z.string().optional(),
          feelings: z.string().optional(),
          messageGoal: z.string().optional(),
          specialMemory: z.string().optional(),
          length: z.enum(['short', 'medium', 'long']).optional(),
          tone: z.enum(['romântico', 'emocionante', 'profundo', 'divertido', 'apaixonado']).optional(),
        })
        .optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos para refinar a carta.' });
      return;
    }

    const couple = await prisma.couple.findUnique({ where: { id: coupleId } });
    const result = await refinePersonalizedLetter({
      currentTitle: parsed.data.currentTitle,
      currentContent: parsed.data.currentContent,
      action: parsed.data.action as RefineAction,
      context: {
        ...parsed.data.context,
        senderName: req.user!.name,
        coupleStory: couple?.storyDescription,
      },
    });

    res.json({
      title: result.title,
      content: result.content,
      provider: result.provider,
    });
  } catch (err) {
    console.error('[AIRefineError]', err);
    res.status(500).json({ error: 'Erro ao refinar a carta.' });
  }
});
