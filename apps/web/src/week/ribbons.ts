import type { ReplayQuestion } from '@ask-once/contract';
import { placeOf, waitOf, type Replayed, type Span } from '@ask-once/engine';
import { seedOf, silkHeight } from '../ui/silk';

export type WeekQuestion = Replayed<ReplayQuestion>;

export type Ribbon = {
  asked: WeekQuestion;
  seed: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

const smallestShare = 0.125;

export function ribbonsOf(
  replayed: readonly WeekQuestion[],
  customerIds: readonly string[],
  span: Span,
  chart: { width: number; rowHeight: number },
): Ribbon[] {
  return replayed.map((asked) => {
    const { id, askedAt, answeredAt, customerId } = asked.question;
    const start = placeOf(span, askedAt) * chart.width;
    const end = placeOf(span, answeredAt) * chart.width;
    const width = Math.max(end - start, chart.width * smallestShare);
    return {
      asked,
      seed: seedOf(id),
      width,
      x: Math.min(start, chart.width - width),
      y: (customerIds.indexOf(customerId) + 0.5) * chart.rowHeight,
      height: silkHeight(waitOf(asked.question)) * (chart.rowHeight / 54),
    };
  });
}

export function waitedUntil(replayed: readonly WeekQuestion[], now: number): number {
  return replayed
    .filter(({ outcome, question }) => outcome.kind === 'asksOwner' && question.askedAt < now)
    .reduce((sum, { question }) => sum + Math.min(now, question.answeredAt) - question.askedAt, 0);
}

export function isWaitingAt({ outcome, question }: WeekQuestion, now: number): boolean {
  return outcome.kind === 'asksOwner' && question.askedAt <= now && now < question.answeredAt;
}
