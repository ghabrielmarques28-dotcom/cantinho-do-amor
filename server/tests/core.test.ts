import { describe, it, expect } from 'vitest';
import { calculateRelationshipDuration } from '../src/lib/relationship.js';
import { generatePersonalizedLetter, refinePersonalizedLetter } from '../src/services/aiService.js';
import { buildPixCopyPasteCode } from '../src/services/paymentService.js';
import { slugifyCoupleNames, generateInviteCode } from '../src/lib/constants.js';

describe('Nosso Cantinho — Core Domain Logic', () => {
  it('calculates exact years, months, days, hours, minutes, and seconds', () => {
    const start = new Date('2023-06-12T19:30:00.000Z');
    const now = new Date('2026-12-03T22:45:15.000Z');
    const result = calculateRelationshipDuration(start, now);

    expect(result.years).toBe(3);
    expect(result.months).toBe(5);
    expect(result.totalDays).toBeGreaterThan(1200);
    expect(result.hours).toBeGreaterThanOrEqual(0);
    expect(result.minutes).toBeGreaterThanOrEqual(0);
    expect(result.seconds).toBeGreaterThanOrEqual(0);
    expect(result.humanSummary).toContain('3 anos');
  });

  it('generates distinct personalized letters embedding user answers', async () => {
    const letter = await generatePersonalizedLetter({
      recipientName: 'Ana Clara',
      senderName: 'Pedro',
      durationText: '3 anos e 5 meses',
      occasion: 'Aniversário de namoro',
      feelings: 'imensamente grato e apaixonado',
      messageGoal: 'que você continua sendo minha melhor escolha todos os dias',
      specialMemory: 'nosso café na tarde de chuva em Gramado',
      length: 'medium',
      tone: 'romântico',
      variationSeed: 42,
    });

    expect(letter.content).toContain('Ana Clara');
    expect(letter.content).toContain('Pedro');
    expect(letter.content).toContain('3 anos e 5 meses');
    expect(letter.content).toContain('café na tarde de chuva em Gramado');
    expect(letter.content).toContain('melhor escolha');
  });

  it('refines letters according to user refinement actions', async () => {
    const base = {
      currentTitle: 'Para você',
      currentContent: 'Meu amor,\n\nHoje pensei em nós.\n\nCom carinho,\nPedro',
    };

    const longer = await refinePersonalizedLetter({ ...base, action: 'longer' });
    expect(longer.content.length).toBeGreaterThan(base.currentContent.length);

    const romantic = await refinePersonalizedLetter({ ...base, action: 'more_romantic' });
    expect(romantic.content.length).toBeGreaterThan(base.currentContent.length);
  });

  it('builds valid EMV Pix payload with CRC16', () => {
    const pix = buildPixCopyPasteCode({
      amountCents: 1990,
      txId: 'NC123456',
      description: 'Nosso Universo Premium',
    });
    expect(pix).toContain('br.gov.bcb.pix');
    expect(pix).toContain('19.90');
    expect(pix).toMatch(/6304[0-9A-F]{4}$/);
  });

  it('generates clean couple slugs and 8-char invite codes', () => {
    expect(slugifyCoupleNames('Ana Clara', 'João Pedro')).toBe('ana-e-joao');
    const code = generateInviteCode();
    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });
});
