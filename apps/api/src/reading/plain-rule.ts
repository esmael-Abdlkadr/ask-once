import type { Limit, Measure } from '@ask-once/contract';
import { amountsIn, withDigits, type Amount } from './amounts.js';

export type RuleWords = {
  limit: Limit | null;
  answer: string | null;
  deciderNames: string[];
  unclear: 'twoNumbers' | null;
};

const atMost = /\b(?:up to|at most|maximum(?: of)?|max|not more than|no more than)\s*\$?\s*$/i;
const atLeast = /\b(?:at least|minimum(?: of)?|not less than|no less than)\s*\$?\s*$/i;
const permission = String.raw`(?:can|may|could|is allowed to|are allowed to|decides?)\b`;

export function readPlainRule(
  spoken: string,
  measure: Measure | null,
  workerNames: readonly string[],
): RuleWords {
  const text = withDigits(spoken);
  const amounts = amountsIn(text).map((amount) => ({
    ...amount,
    bound: boundBefore(text, amount),
  }));
  const deciderNames = workerNames.filter((name) => decides(name, workerNames, text));
  const usable = measure ? amounts.filter(({ unit }) => unit === measure.unit) : amounts;
  const marked = usable.filter(({ bound }) => bound !== null);
  const candidates = marked.length > 0 ? marked : measure ? usable : [];
  const [found, ...others] = distinct(candidates);

  if (others.length > 0) {
    return { limit: null, answer: null, deciderNames, unclear: 'twoNumbers' };
  }
  if (found) {
    const bound = found.bound ?? measure?.bound ?? 'atMost';
    const limit = { unit: found.unit, bound, value: found.value };
    return { limit, answer: null, deciderNames, unclear: null };
  }
  const isOnlyPermission = deciderNames.length > 0 && text.split(/\s+/).length <= 8;
  return {
    limit: null,
    answer: isOnlyPermission ? null : spoken.trim(),
    deciderNames,
    unclear: null,
  };
}

function boundBefore(text: string, { startsAt }: Amount): Limit['bound'] | null {
  const before = text.slice(0, startsAt);
  if (atMost.test(before)) {
    return 'atMost';
  }
  return atLeast.test(before) ? 'atLeast' : null;
}

function decides(name: string, allNames: readonly string[], text: string): boolean {
  const anyName = allNames.map(escaped).join('|');
  const others = String.raw`(?:\s*(?:,|and|or)\s*(?:${anyName}))*`;
  const isSubject = new RegExp(`\\b${escaped(name)}\\b${others}\\s+${permission}`, 'i');
  const isNamedOnly = new RegExp(
    `\\b(?:only|just)\\s+(?:(?:${anyName})\\s*(?:,|and|or)\\s*)*${escaped(name)}\\b`,
    'i',
  );
  return isSubject.test(text) || isNamedOnly.test(text);
}

function distinct<Item extends { value: number; unit: string }>(items: readonly Item[]): Item[] {
  return items.filter(
    ({ value, unit }, index) =>
      items.findIndex((item) => item.value === value && item.unit === unit) === index,
  );
}

function escaped(name: string): string {
  return name.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
