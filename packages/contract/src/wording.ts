import type { Deciders, Limit, Member } from './company.js';
import type { Stage } from './deals.js';
import type { LiveQuestion } from './questions.js';

const minuteMs = 60_000;

export function amountText(unit: Limit['unit'], value: number): string {
  switch (unit) {
    case 'percent':
      return `${value}%`;
    case 'dollars':
      return moneyText(value);
    case 'hours':
      return value >= 48 && value % 24 === 0 ? `${value / 24} days` : `${value} hours`;
  }
}

export function moneyText(dollars: number): string {
  const cents = Number.isInteger(dollars) ? 0 : 2;
  return `$${dollars.toLocaleString('en-US', { minimumFractionDigits: cents, maximumFractionDigits: 2 })}`;
}

export function stageText(stage: Stage): string {
  switch (stage) {
    case 'new':
      return 'New';
    case 'talking':
      return 'Talking';
    case 'offer':
      return 'Offer sent';
    case 'won':
      return 'Won';
    case 'lost':
      return 'Lost';
  }
}

export function limitText({ unit, bound, value }: Limit): string {
  const amount = amountText(unit, value);
  switch (bound) {
    case 'atMost':
      return `Up to ${amount}`;
    case 'atLeast':
      return unit === 'hours' ? `At least ${amount} before` : `At least ${amount}`;
  }
}

export function outsideLimitText({ unit, bound, value }: Limit): string {
  const amount = amountText(unit, value);
  return bound === 'atMost' ? `above the ${amount} limit` : `less than ${amount}`;
}

export function decidersText(deciders: Deciders, members: readonly Member[]): string {
  switch (deciders.kind) {
    case 'team':
      return 'Anyone in the team';
    case 'people':
      return `Only ${joinNames(namesOf(deciders.memberIds, members))}`;
  }
}

export function namesOf(ids: readonly string[], members: readonly Member[]): string[] {
  return members.filter(({ id }) => ids.includes(id)).map(({ name }) => name);
}

export function joinNames(names: readonly string[]): string {
  const [last = '', ...others] = names.toReversed();
  return others.length === 0 ? last : `${others.toReversed().join(', ')} and ${last}`;
}

export function waitText(waitMs: number): string {
  const minutes = Math.round(waitMs / minuteMs);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

export function hoursText(waitMs: number): string {
  const hours = Math.round(waitMs / (60 * minuteMs));
  return hours === 1 ? '1 hour' : `${hours} hours`;
}

export function timesText(times: number): string {
  return times === 1 ? '1 time' : `${times} times`;
}

export function draftMessage(
  { amount, limit }: Pick<LiveQuestion, 'amount' | 'limit'>,
  customerName: string,
  isYes: boolean,
): string {
  if (isYes) {
    const what =
      limit && amount !== null ? ` ${amountText(limit.unit, amount)} is fine` : ' that is fine';
    return `Hi ${customerName}, yes,${what}.`;
  }
  if (limit?.bound === 'atMost') {
    return `Hi ${customerName}, I can do ${amountText(limit.unit, limit.value)}. Is that OK for you?`;
  }
  return `Hi ${customerName}, sorry, that is not possible this time.`;
}
