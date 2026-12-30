import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { decide, type Ask } from './decide.js';
import type { Rule } from './rule.js';

const discount: Rule = {
  id: 'rule',
  topicId: 'discount',
  customerId: null,
  limit: { unit: 'percent', bound: 'atMost', value: 10 },
  answer: null,
  deciders: { kind: 'team' },
  validUntil: 1_000,
};

const ask: Ask = {
  topicId: 'discount',
  customerId: 'ruth',
  askedBy: 'sara',
  amount: 10,
  askedAt: 500,
};

describe('decide', () => {
  it('says yes up to the limit and asks the owner above it', () => {
    expect(decide(ask, [discount])).toEqual({ kind: 'answered', ruleId: 'rule' });
    expect(decide({ ...ask, amount: 10.01 }, [discount])).toEqual({
      kind: 'asksOwner',
      reason: 'outsideLimit',
      ruleId: 'rule',
    });
  });

  it('asks the owner when nobody made a rule', () => {
    expect(decide(ask, [])).toMatchObject({ reason: 'noRule' });
    expect(decide({ ...ask, topicId: null }, [discount])).toMatchObject({ reason: 'noRule' });
  });

  it('asks the owner when the amount is not clear', () => {
    expect(decide({ ...ask, amount: null }, [discount])).toMatchObject({ reason: 'amountUnclear' });
  });

  it('stops using a rule after its last day', () => {
    expect(decide({ ...ask, askedAt: 1_000 }, [discount])).toMatchObject({ reason: 'ruleEnded' });
  });

  it('sends the question to the person who may decide', () => {
    const onlySara: Rule = { ...discount, deciders: { kind: 'people', memberIds: ['sara'] } };
    expect(decide(ask, [onlySara])).toMatchObject({ kind: 'answered' });
    expect(decide({ ...ask, askedBy: 'leo' }, [onlySara])).toEqual({
      kind: 'asksPerson',
      ruleId: 'rule',
      memberIds: ['sara'],
    });
  });

  it('asks the owner when two rules speak about the same thing', () => {
    const second: Rule = { ...discount, id: 'second' };
    expect(decide(ask, [discount, second])).toMatchObject({ reason: 'rulesDisagree' });
  });

  it('prefers the rule of one customer', () => {
    const forRuth: Rule = {
      ...discount,
      id: 'ruth-only',
      customerId: 'ruth',
      limit: { unit: 'percent', bound: 'atMost', value: 5 },
    };
    expect(decide(ask, [discount, forRuth])).toMatchObject({
      reason: 'outsideLimit',
      ruleId: 'ruth-only',
    });
    expect(decide({ ...ask, customerId: 'tom' }, [discount, forRuth])).toMatchObject({
      kind: 'answered',
      ruleId: 'rule',
    });
  });

  it('needs enough notice when the limit is a minimum', () => {
    const move: Rule = { ...discount, limit: { unit: 'hours', bound: 'atLeast', value: 24 } };
    expect(decide({ ...ask, amount: 24 }, [move])).toMatchObject({ kind: 'answered' });
    expect(decide({ ...ask, amount: 23 }, [move])).toMatchObject({ reason: 'outsideLimit' });
  });

  it('never says yes above the limit', async () => {
    await fc.assert(
      fc.property(fc.double({ min: 0, max: 1_000, noNaN: true }), (amount) => {
        const { kind } = decide({ ...ask, amount }, [discount]);
        expect(kind).toBe(amount <= 10 ? 'answered' : 'asksOwner');
      }),
    );
  });
});
