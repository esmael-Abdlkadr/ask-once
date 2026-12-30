import { randomUUID } from 'node:crypto';
import {
  engineQuestion,
  engineRule,
  type AskResult,
  type Company,
  type LiveQuestion,
  type Week,
} from '@ask-once/contract';
import { repeatedTopics, replay, totalsOf } from '@ask-once/engine';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { mondayMorning, startApp } from './testing/start-app.js';

const hourMs = 3_600_000;
const upToTen = 'Up to 10% is fine. Anyone in the team can say yes. Above that, ask me.';

type App = Awaited<ReturnType<typeof startApp>>;
type Client = ReturnType<App['client']>;

let app: App;
let mia: Client;
let sara: Client;
let leo: Client;
let company: Company;

beforeAll(async () => {
  app = await startApp();
});

afterAll(() => app.close());

beforeEach(async () => {
  app.setTime(mondayMorning);
  mia = app.client((await app.client().open('cleaning')).token);
  company = await mia.company();
  sara = await workerClient('Sara');
  leo = await workerClient('Leo');
});

async function workerClient(name: string): Promise<Client> {
  const invite = (await mia.invites()).find(({ memberId }) => memberId === idOf(name));
  return app.client((await app.client().join(invite?.code ?? '')).token);
}

function idOf(name: string): string {
  const found = [...company.members, ...company.customers].find((one) => one.name === name);
  if (!found) {
    throw new Error(`${name} is not here`);
  }
  return found.id;
}

function topicId(question: string): string {
  return company.topics.find((topic) => topic.question === question)?.id ?? '';
}

function discountTopic() {
  return { kind: 'topic', topicId: topicId('Can I give a discount?') } as const;
}

async function sayRule(spoken: string, about: Parameters<Client['readRule']>[0] = discountTopic()) {
  const { limit, answer, deciders, validUntil } = await mia.readRule(about, spoken);
  return mia.turnOn({ about, customerId: null, limit, answer, deciders, validUntil, spoken });
}

function asked(result: AskResult): LiveQuestion {
  if (result.kind !== 'asked') {
    throw new Error(`We still need the ${result.missing}`);
  }
  return result.question;
}

describe('the replay', () => {
  it('shows the numbers from the design before and after the rule', async () => {
    const weeks = (await mia.send('GET', '/weeks')).body as Week[];
    const [lastWeek, olderWeek] = weeks.map(({ questions }) => questions.map(engineQuestion));
    expect(weeks[0]?.startsAt).toBe('2026-12-06T21:00:00.000Z');
    expect(weeks[1]?.startsAt).toBe('2026-11-29T21:00:00.000Z');

    expect(totalsOf(replay(lastWeek ?? [], []))).toMatchObject({
      questions: 23,
      waited: 23,
      waitMs: 41 * hourMs,
    });
    expect(repeatedTopics(lastWeek ?? []).map(({ times }) => times)).toEqual([5, 4, 3, 2]);

    const rule = engineRule(await sayRule(upToTen));
    expect(totalsOf(replay(lastWeek ?? [], [rule]))).toMatchObject({
      answered: 4,
      waited: 19,
      waitMs: 15 * hourMs,
    });
    const discounts = (olderWeek ?? []).filter((question) => question.topicId === rule.topicId);
    expect(totalsOf(replay(discounts, [rule]))).toMatchObject({ answered: 3, waited: 3 });
  });
});

describe('a rule', () => {
  it('is read from the words of the owner', async () => {
    const draft = await mia.readRule(discountTopic(), 'Up to ten percent. Only Sara can say yes.');
    expect(draft).toEqual({
      limit: { unit: 'percent', bound: 'atMost', value: 10 },
      answer: null,
      deciders: { kind: 'people', memberIds: [idOf('Sara')] },
      validUntil: '2027-06-30T20:59:59.000Z',
      unclear: null,
      readBy: 'code',
    });
  });

  it('gets a new version and replaces the old one', async () => {
    expect(await sayRule(upToTen)).toMatchObject({ version: 1, learnedFrom: 5 });
    await sayRule('Up to 12% is fine.');
    expect((await mia.company()).rules).toMatchObject([{ version: 2, limit: { value: 12 } }]);
  });

  it('cannot have a number that nobody said', async () => {
    const reply = await mia.send('POST', '/rules', {
      about: discountTopic(),
      customerId: null,
      limit: { unit: 'percent', bound: 'atMost', value: 50 },
      answer: null,
      deciders: { kind: 'team' },
      validUntil: '2027-06-30T00:00:00Z',
      spoken: upToTen,
    });
    expect(reply.status).toBe(400);
  });

  it('can only be made by the owner', async () => {
    const reply = await sara.send('POST', '/rules/read', {
      about: discountTopic(),
      spoken: upToTen,
    });
    expect(reply.status).toBe(403);
    expect((await sara.send('GET', '/invites')).status).toBe(403);
    expect((await sara.send('GET', '/weeks')).status).toBe(403);
    expect((await app.client().send('GET', '/company')).status).toBe(401);
  });

  it('works for a question that the owner adds', async () => {
    const about = { kind: 'newQuestion', question: 'Can I order material?' } as const;
    await sayRule('Up to 200 dollars, just order it.', about);
    const question = asked(
      await leo.ask({
        id: randomUUID(),
        words: 'Can I order material for $150 for Hugo?',
      }),
    );
    expect(question.answer).toMatchObject({ isYes: true, proof: { setBy: 'Mia' } });
  });
});

describe('a question from the phone', () => {
  it('gets a yes with proof at once', async () => {
    await sayRule(upToTen);
    const question = asked(
      await sara.ask({ id: randomUUID(), words: 'Ruth wants 10% off. Can I say yes?' }),
    );
    expect(question).toMatchObject({
      customerId: idOf('Ruth'),
      amount: 10,
      waitsFor: [],
      answer: { isYes: true, proof: { version: 1, setBy: 'Mia', learnedFrom: 5 } },
    });
    expect(await mia.waiting()).toEqual([]);
  });

  it('goes to the owner above the limit and comes back with a message', async () => {
    await sayRule(upToTen);
    const { id, reason } = asked(
      await leo.ask({ id: randomUUID(), words: 'Daniel wants 15% off again' }),
    );
    expect(reason).toBe('outsideLimit');
    expect(await mia.waiting()).toMatchObject([{ id, limit: { value: 10 } }]);

    const answer = {
      isYes: false,
      words: null,
      message: 'Hi Daniel, I can do 10%. Is that OK for you?',
    };
    expect((await leo.send('POST', `/questions/${id}/answer`, answer)).status).toBe(403);
    expect((await mia.send('POST', `/questions/${id}/answer`, answer)).status).toBe(200);
    expect((await mia.send('POST', `/questions/${id}/answer`, answer)).status).toBe(409);
    expect(await mia.waiting()).toEqual([]);

    const daniel = await mia.customer(idOf('Daniel'));
    expect(daniel.waitedMs).toBe(370 * 60_000);
    expect(daniel.open[0]).toMatchObject({ waitingFor: 'customer', text: answer.message });
    expect(daniel.story.at(-1)).toMatchObject({ words: answer.message });
  });

  it('goes to Sara when only Sara may decide', async () => {
    await sayRule('Up to 10% is fine. Only Sara can say yes.');
    const { waitsFor } = asked(
      await leo.ask({ id: randomUUID(), words: 'Tom wants 5% less, OK?' }),
    );
    expect(waitsFor).toEqual([idOf('Sara')]);
    expect(await mia.waiting()).toEqual([]);
    expect(await sara.waiting()).toHaveLength(1);
  });

  it('asks back when the customer or the number is missing', async () => {
    await sayRule(upToTen);
    const id = randomUUID();
    const words = 'He wants a discount';
    expect(await sara.ask({ id, words })).toMatchObject({ missing: 'customer' });
    const customerId = idOf('Hugo');
    expect(await sara.ask({ id, words, customerId })).toMatchObject({ missing: 'amount' });
    expect(asked(await sara.ask({ id, words, customerId, amount: 8 })).answer?.isYes).toBe(true);
  });

  it('is saved one time when the phone sends it again', async () => {
    const request = { id: randomUUID(), words: 'Is our spray safe for the cat of Aisha?' };
    const first = asked(await sara.ask(request));
    expect(asked(await sara.ask(request))).toEqual(first);
    expect(await mia.waiting()).toHaveLength(1);
  });

  it('goes to the owner after the last day of the rule', async () => {
    await sayRule(upToTen);
    const invites = await mia.invites();
    const code = invites.find(({ memberId }) => memberId === idOf('Sara'))?.code ?? '';
    app.setTime(new Date('2027-07-01T08:00:00Z'));
    const saraLater = app.client((await app.client().join(code)).token);
    const { reason } = asked(await saraLater.ask({ id: randomUUID(), words: 'Ruth wants 5% off' }));
    expect(reason).toBe('ruleEnded');
  });

  it('gives the exact words of the owner for a normal answer', async () => {
    const about = { kind: 'topic', topicId: topicId('What does extra work cost?') } as const;
    await sayRule('Extra work is 35 dollars an hour.', about);
    const { answer } = asked(
      await leo.ask({ id: randomUUID(), words: 'How much is the oven for Maria?' }),
    );
    expect(answer).toMatchObject({ words: 'Extra work is 35 dollars an hour.', isYes: true });
  });
});

describe('two companies', () => {
  it('never see each other', async () => {
    const { id } = asked(await sara.ask({ id: randomUUID(), words: 'Maria lost her key' }));
    const nora = app.client((await app.client().open('solar')).token);
    expect((await nora.send('GET', `/questions/${id}`)).status).toBe(404);
    expect((await nora.send('GET', `/customers/${idOf('Maria')}`)).status).toBe(404);
    const about = discountTopic();
    expect((await nora.send('POST', '/rules/read', { about, spoken: upToTen })).status).toBe(404);
  });
});

describe('an example copy', () => {
  it('is removed after thirty days', async () => {
    app.setTime(new Date('2027-01-12T06:00:00Z'));
    await app.client().open('solar');
    expect((await mia.send('GET', '/company')).status).toBe(200);
    app.setTime(new Date('2027-01-14T06:00:00Z'));
    await app.client().open('solar');
    expect((await mia.send('GET', '/company')).status).toBe(401);
  });
});
