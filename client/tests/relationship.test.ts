import { describe, it, expect } from 'vitest';
import { calculateRelationshipDuration, getDateCountdownInfo } from '../src/lib/relationship';

describe('Client Relationship Math', () => {
  it('computes real-time counter breakdown accurately', () => {
    const start = new Date('2024-01-15T10:00:00.000Z');
    const now = new Date('2026-03-20T12:30:45.000Z');
    const dur = calculateRelationshipDuration(start, now);

    expect(dur.years).toBe(2);
    expect(dur.months).toBe(2);
    expect(dur.days).toBe(5);
    expect(dur.hours).toBe(2);
    expect(dur.minutes).toBe(30);
    expect(dur.seconds).toBe(45);
  });

  it('computes next recurring anniversary countdown', () => {
    const now = new Date('2026-05-01T12:00:00.000Z');
    const info = getDateCountdownInfo('2023-06-12T12:00:00.000Z', true, now);
    expect(info.isFuture).toBe(true);
    expect(info.daysUntil).toBeGreaterThan(30);
  });
});
