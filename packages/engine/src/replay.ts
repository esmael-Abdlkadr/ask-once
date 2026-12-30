import { decide, type Ask, type Outcome } from './decide.js';
import type { Rule } from './rule.js';

export type PastQuestion = Ask & {
  id: string;
  answeredAt: number;
};

export type Replayed<Question extends PastQuestion> = {
  question: Question;
  outcome: Outcome;
};

export type Totals = {
  questions: number;
  answered: number;
  toPeople: number;
  waited: number;
  waitMs: number;
};

export function replay<Question extends PastQuestion>(
  questions: readonly Question[],
  rules: readonly Rule[],
): Replayed<Question>[] {
  return questions.map((question) => ({ question, outcome: decide(question, rules) }));
}

export function waitOf({ askedAt, answeredAt }: PastQuestion): number {
  return answeredAt - askedAt;
}

export function totalsOf(replayed: readonly Replayed<PastQuestion>[]): Totals {
  const waiting = replayed.filter(({ outcome }) => outcome.kind === 'asksOwner');
  return {
    questions: replayed.length,
    answered: replayed.filter(({ outcome }) => outcome.kind === 'answered').length,
    toPeople: replayed.filter(({ outcome }) => outcome.kind === 'asksPerson').length,
    waited: waiting.length,
    waitMs: waiting.reduce((sum, { question }) => sum + waitOf(question), 0),
  };
}

export type RepeatedTopic = { topicId: string; times: number };

export function repeatedTopics(asks: readonly Ask[]): RepeatedTopic[] {
  const times = new Map<string, number>();
  for (const { topicId } of asks) {
    if (topicId !== null) {
      times.set(topicId, (times.get(topicId) ?? 0) + 1);
    }
  }
  return [...times]
    .filter(([, count]) => count > 1)
    .map(([topicId, count]) => ({ topicId, times: count }))
    .sort((a, b) => b.times - a.times);
}
