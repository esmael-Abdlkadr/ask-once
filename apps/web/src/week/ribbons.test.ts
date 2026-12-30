import type { ReplayQuestion } from '@ask-once/contract';
import { describe, expect, it } from 'vitest';
import { ribbonsOf, waitedUntil, type WeekQuestion } from './ribbons';

const hourMs = 3_600_000;
const span = { startsAt: 0, days: 5 };
const chart = { width: 1_000, rowHeight: 54 };

function asked(
  startHour: number,
  waitHours: number,
  kind: 'answered' | 'asksOwner' = 'asksOwner',
): WeekQuestion {
  const question: ReplayQuestion = {
    id: `0000000${startHour}`,
    customerId: 'maria',
    askedBy: 'sara',
    topicId: null,
    amount: null,
    askedAt: startHour * hourMs,
    answeredAt: (startHour + waitHours) * hourMs,
    words: 'Can I give a discount?',
    answer: 'Yes.',
  };
  return kind === 'answered'
    ? { question, outcome: { kind, ruleId: 'rule' } }
    : { question, outcome: { kind, reason: 'noRule', ruleId: null } };
}

describe('ribbonsOf', () => {
  it('makes a long wait longer and higher than a short one', () => {
    const [short, long] = ribbonsOf([asked(9, 1), asked(9, 30)], ['maria'], span, chart);
    expect(long?.width).toBeCloseTo(250);
    expect(long?.width).toBeGreaterThan(short?.width ?? Infinity);
    expect(long?.height).toBeGreaterThan(short?.height ?? Infinity);
  });

  it('keeps a late ribbon inside the chart', () => {
    const [late] = ribbonsOf([asked(119, 1)], ['maria'], span, chart);
    expect((late?.x ?? 0) + (late?.width ?? 0)).toBeLessThanOrEqual(chart.width);
  });
});

describe('waitedUntil', () => {
  it('counts only what waited for the owner until now', () => {
    const week = [asked(9, 4), asked(10, 2, 'answered'), asked(40, 1)];
    expect(waitedUntil(week, 11 * hourMs)).toBe(2 * hourMs);
    expect(waitedUntil(week, 100 * hourMs)).toBe(5 * hourMs);
  });
});
