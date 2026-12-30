import { exampleCompanies } from '@ask-once/examples';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';
import { amountsIn } from './amounts.js';
import type { LanguageModel } from './language-model.js';
import { keywordsOf, readPlainQuestion } from './plain-question.js';
import { readPlainRule } from './plain-rule.js';
import { Reader } from './reader.js';

const team = ['Sara', 'Leo', 'Nina', 'Omar'];
const percent = { unit: 'percent', bound: 'atMost' } as const;
const notice = { unit: 'hours', bound: 'atLeast' } as const;

describe('amountsIn', () => {
  it.each([
    ['10% off', 'percent', 10],
    ['ten percent', 'percent', 10],
    ['twelve and a half? No, 12.5 percent', 'percent', 12.5],
    ['$2,500 off', 'dollars', 2500],
    ['thirty-five dollars', 'dollars', 35],
    ['one hundred and twenty dollars', 'dollars', 120],
    ['two thousand five hundred dollars', 'dollars', 2500],
    ['three days before', 'hours', 72],
    ['a day before', 'hours', 24],
    ['one week', 'hours', 168],
  ])('reads "%s"', (words, unit, value) => {
    expect(amountsIn(words)).toMatchObject([{ unit, value }]);
  });

  it.each(['Anyone can say yes', 'Look at gate 4471', 'No one is there', '$35'])(
    'reads at most one number in "%s"',
    (words) => {
      expect(amountsIn(words).length).toBeLessThanOrEqual(1);
    },
  );
});

describe('readPlainRule', () => {
  it('reads the sentence from the demo', () => {
    expect(
      readPlainRule(
        'Up to 10% is fine. Anyone in the team can say yes. Above that, ask me.',
        percent,
        team,
      ),
    ).toEqual({
      limit: { unit: 'percent', bound: 'atMost', value: 10 },
      answer: null,
      deciderNames: [],
      unclear: null,
    });
  });

  it.each([
    ['Up to ten percent is fine. Sara can say yes. Above that, ask me.', ['Sara']],
    ['10% is OK but only Sara', ['Sara']],
    ['Sara and Leo can give up to 10%', ['Sara', 'Leo']],
    ['Up to 10%, only Sara or Omar', ['Sara', 'Omar']],
    ['Tell Sara that up to 10% is fine', []],
  ])('knows who may say yes in "%s"', (spoken, deciderNames) => {
    expect(readPlainRule(spoken, percent, team)).toMatchObject({
      limit: { value: 10 },
      deciderNames,
    });
  });

  it('takes the number after "up to" when there are two', () => {
    expect(readPlainRule('Up to 10% is fine, for 15% call me', percent, team).limit?.value).toBe(
      10,
    );
  });

  it('does not choose between two numbers', () => {
    expect(readPlainRule('10% or maybe 15%', percent, team)).toMatchObject({
      limit: null,
      unclear: 'twoNumbers',
    });
  });

  it('reads a minimum time', () => {
    expect(readPlainRule('Yes, if they tell us a day before.', notice, team).limit).toEqual({
      unit: 'hours',
      bound: 'atLeast',
      value: 24,
    });
  });

  it('keeps the exact words when the answer is not a limit', () => {
    const spoken = 'Extra work is 35 dollars an hour.';
    expect(readPlainRule(spoken, null, team)).toMatchObject({ limit: null, answer: spoken });
  });

  it('understands every example sentence', () => {
    for (const { topics, workers } of exampleCompanies) {
      for (const { measure, sayThis } of topics) {
        const read = readPlainRule(
          sayThis,
          measure,
          workers.map(({ name }) => name),
        );
        expect(read.unclear).toBeNull();
        expect(read.limit?.unit).toBe(measure?.unit);
        expect(read.limit?.bound).toBe(measure?.bound);
      }
    }
  });
});

describe('readPlainQuestion', () => {
  const topics = [
    { id: 'discount', measure: percent, keywords: ['discount', 'off', 'less'] },
    { id: 'move', measure: notice, keywords: ['move', 'another day'] },
    { id: 'extra', measure: null, keywords: ['cost', 'how much'] },
  ];
  const customers = ['Ruth', 'Tom', 'Daniel'].map((name) => ({ id: name.toLowerCase(), name }));

  it.each([
    ['Ruth wants 10% off. Can I say yes?', 'ruth', 'discount', 10],
    ['Can we move the visit of Tom? He told us two days before.', 'tom', 'move', 48],
    ['How much is the oven for Daniel?', 'daniel', 'extra', null],
    ['Ruth and Tom want 5% less', null, 'discount', 5],
    ['Tom wants some discount', 'tom', 'discount', null],
    ['Is our spray safe for cats?', null, null, null],
    ['We are off to lunch and may move', null, null, null],
  ])('reads "%s"', (words, customerId, topicId, amount) => {
    expect(readPlainQuestion(words, topics, customers)).toEqual({ customerId, topicId, amount });
  });

  it('makes keywords for a new question', () => {
    expect(keywordsOf('Can I order material for the garden?')).toEqual([
      'order',
      'material',
      'garden',
    ]);
  });
});

describe('Reader with a model', () => {
  const answering = (reply: unknown): LanguageModel => ({
    ask: <Output>(_: string, __: string, answer: ZodType<Output>) =>
      Promise.resolve(answer.parse(reply)),
  });

  it('never keeps a number that the owner did not say', async () => {
    const reader = new Reader(
      answering({ kind: 'limit', unit: 'percent', bound: 'atMost', value: 20, deciderNames: [] }),
    );
    expect(await reader.rule('Discount?', 'Up to 10% is fine', percent, team)).toMatchObject({
      limit: { value: 10 },
      readBy: 'code',
    });
  });

  it('never lets a stranger decide', async () => {
    const reader = new Reader(
      answering({
        kind: 'limit',
        unit: 'percent',
        bound: 'atMost',
        value: 10,
        deciderNames: ['Sara', 'Eve'],
      }),
    );
    expect(await reader.rule('Discount?', 'Sara: 10%', percent, team)).toMatchObject({
      deciderNames: ['Sara'],
      readBy: 'ai',
    });
  });

  it('drops an amount that the worker did not say', async () => {
    const reader = new Reader(answering({ topicNumber: 1, customerName: 'Ruth', amount: 5 }));
    const topics = [
      { id: 'd', question: 'Can I give a discount?', measure: percent, keywords: [] },
    ];
    expect(
      await reader.question('Can she pay a bit nicer?', topics, [{ id: 'ruth', name: 'Ruth' }]),
    ).toEqual({ topicId: 'd', customerId: 'ruth', amount: null });
  });
});
