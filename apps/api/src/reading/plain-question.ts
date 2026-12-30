import type { Measure } from '@ask-once/contract';
import { amountsIn } from './amounts.js';

export type KnownTopic = { id: string; measure: Measure | null; keywords: readonly string[] };
export type KnownCustomer = { id: string; name: string };

export type QuestionWords = {
  customerId: string | null;
  topicId: string | null;
  amount: number | null;
};

const smallWords = new Set([
  'about',
  'and',
  'any',
  'are',
  'can',
  'does',
  'for',
  'have',
  'how',
  'may',
  'must',
  'our',
  'shall',
  'should',
  'that',
  'the',
  'them',
  'they',
  'this',
  'what',
  'when',
  'where',
  'who',
  'will',
  'with',
  'you',
  'your',
]);

export function readPlainQuestion(
  words: string,
  topics: readonly KnownTopic[],
  customers: readonly KnownCustomer[],
): QuestionWords {
  const amounts = amountsIn(words);
  const topic = onlyBest(
    topics.map((candidate) => ({
      candidate,
      points:
        candidate.keywords.filter((keyword) => says(words, keyword)).length +
        (amounts.some(({ unit }) => unit === candidate.measure?.unit) ? 0.5 : 0),
    })),
  );
  const named = customersIn(words, customers);
  const fitting = amounts.filter(({ unit }) => unit === topic?.measure?.unit);
  return {
    customerId: named.length === 1 ? (named[0]?.id ?? null) : null,
    topicId: topic?.id ?? null,
    amount: fitting.length === 1 ? (fitting[0]?.value ?? null) : null,
  };
}

function customersIn(words: string, customers: readonly KnownCustomer[]): KnownCustomer[] {
  const byFullName = customers.filter(({ name }) => says(words, name));
  if (byFullName.length > 0) {
    return byFullName;
  }
  return customers.filter(({ name }) => {
    const [first = ''] = name.split(' ');
    return first.length > 2 && !smallWords.has(first.toLowerCase()) && says(words, first);
  });
}

export function keywordsOf(question: string): string[] {
  const words = question.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  return [...new Set(words.filter((word) => word.length > 2 && !smallWords.has(word)))];
}

function says(words: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  return new RegExp(`(?<![\\p{L}\\d])${escaped}(?![\\p{L}\\d])`, 'iu').test(words);
}

function onlyBest(ranked: readonly { candidate: KnownTopic; points: number }[]): KnownTopic | null {
  const [best, second] = ranked.toSorted((a, b) => b.points - a.points);
  if (!best || best.points < 1 || best.points === second?.points) {
    return null;
  }
  return best.candidate;
}
