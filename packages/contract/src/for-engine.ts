import type * as engine from '@ask-once/engine';
import type { Rule } from './company.js';
import type { PastQuestion, Week } from './weeks.js';

export type ReplayQuestion = engine.PastQuestion & {
  customerId: string;
  words: string;
  answer: string;
};

export function engineRule(
  rule: Pick<
    Rule,
    'id' | 'topicId' | 'customerId' | 'limit' | 'answer' | 'deciders' | 'validUntil'
  >,
): engine.Rule {
  return { ...rule, validUntil: Date.parse(rule.validUntil) };
}

export function engineQuestion(question: PastQuestion): ReplayQuestion {
  return {
    ...question,
    askedAt: Date.parse(question.askedAt),
    answeredAt: Date.parse(question.answeredAt),
  };
}

export function engineSpan({ startsAt, days }: Pick<Week, 'startsAt' | 'days'>): engine.Span {
  return { startsAt: Date.parse(startsAt), days };
}
