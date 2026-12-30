import { fits, mayDecide, type Rule } from './rule.js';

export type Ask = {
  topicId: string | null;
  customerId: string | null;
  askedBy: string;
  amount: number | null;
  askedAt: number;
};

export type OwnerReason =
  'noRule' | 'ruleEnded' | 'rulesDisagree' | 'amountUnclear' | 'outsideLimit';

export type Outcome =
  | { kind: 'answered'; ruleId: string }
  | { kind: 'asksPerson'; ruleId: string; memberIds: readonly string[] }
  | { kind: 'asksOwner'; reason: OwnerReason; ruleId: string | null };

export function decide(ask: Ask, rules: readonly Rule[]): Outcome {
  const known = rules.filter(
    ({ topicId, customerId }) =>
      topicId === ask.topicId && (customerId === null || customerId === ask.customerId),
  );
  if (known.length === 0) {
    return asksOwner('noRule');
  }
  const valid = known.filter(({ validUntil }) => validUntil > ask.askedAt);
  const forThisCustomer = valid.filter(({ customerId }) => customerId !== null);
  const [rule, ...others] = forThisCustomer.length > 0 ? forThisCustomer : valid;
  if (!rule) {
    return asksOwner('ruleEnded', known[0]?.id);
  }
  if (others.length > 0) {
    return asksOwner('rulesDisagree', rule.id);
  }
  return applyRule(ask, rule);
}

function applyRule(ask: Ask, { id, limit, deciders }: Rule): Outcome {
  if (limit && ask.amount === null) {
    return asksOwner('amountUnclear', id);
  }
  if (limit && ask.amount !== null && !fits(limit, ask.amount)) {
    return asksOwner('outsideLimit', id);
  }
  if (deciders.kind === 'people' && !mayDecide(deciders, ask.askedBy)) {
    return { kind: 'asksPerson', ruleId: id, memberIds: deciders.memberIds };
  }
  return { kind: 'answered', ruleId: id };
}

function asksOwner(reason: OwnerReason, ruleId: string | null = null): Outcome {
  return { kind: 'asksOwner', reason, ruleId };
}
