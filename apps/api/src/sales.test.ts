import { randomUUID } from 'node:crypto';
import type { Company, CustomerPage, Deal, ImportResult, Task } from '@ask-once/contract';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { mondayMorning, startApp } from './testing/start-app.js';

type App = Awaited<ReturnType<typeof startApp>>;
type Client = ReturnType<App['client']>;

const someone = {
  name: 'Zoe Miller',
  about: 'Yoga room',
  kind: 'lead',
  phone: '+1 212 555 0199',
  email: 'zoe@example.com',
  address: '',
};

let app: App;
let mia: Client;
let sara: Client;
let company: Company;

beforeAll(async () => {
  app = await startApp();
});

afterAll(() => app.close());

beforeEach(async () => {
  app.setTime(mondayMorning);
  mia = app.client((await app.client().open('cleaning')).token);
  company = await mia.company();
  const invite = (await mia.invites()).find(({ memberId }) => memberId === idOf('Sara'));
  sara = app.client((await app.client().join(invite?.code ?? '')).token);
});

function idOf(name: string): string {
  const found = [...company.members, ...company.customers].find((one) => one.name === name);
  if (!found) {
    throw new Error(`${name} is not here`);
  }
  return found.id;
}

async function dealOf(name: string): Promise<Deal> {
  const found = (await mia.deals()).find(({ customerId }) => customerId === idOf(name));
  if (!found) {
    throw new Error(`${name} has no deal`);
  }
  return found;
}

async function sayDiscountRule(): Promise<void> {
  const spoken = 'Up to 10% is fine. Anyone in the team can say yes. Above that, ask me.';
  const topic = company.topics.find(({ question }) => question === 'Can I give a discount?');
  const about = { kind: 'topic', topicId: topic?.id ?? '' } as const;
  const { limit, answer, deciders, validUntil } = await mia.readRule(about, spoken);
  await mia.turnOn({ about, customerId: null, limit, answer, deciders, validUntil, spoken });
}

describe('a customer', () => {
  it('can be added, changed and archived', async () => {
    const added = (await mia.send('POST', '/customers', someone)).body as CustomerPage;
    expect(added).toMatchObject({ name: 'Zoe Miller', kind: 'lead', address: null, story: [] });

    const changed = { ...someone, about: 'Two yoga rooms', phone: null };
    expect((await mia.send('PUT', `/customers/${added.id}`, changed)).body).toMatchObject({
      about: 'Two yoga rooms',
      phone: null,
    });
    await mia.send('PUT', `/customers/${added.id}/archive`, { isArchived: true });
    expect((await mia.customers()).at(-1)).toMatchObject({ id: added.id, isArchived: true });
  });

  it('needs a name and a real email address', async () => {
    expect((await mia.send('POST', '/customers', { ...someone, name: ' ' })).status).toBe(400);
    expect((await mia.send('POST', '/customers', { ...someone, email: 'zoe' })).body).toMatchObject(
      {
        message: 'This email address is not right.',
      },
    );
  });

  it('is found by the first name', async () => {
    const { id } = (await mia.send('POST', '/customers', someone)).body as CustomerPage;
    const asked = await sara.ask({ id: randomUUID(), words: 'Zoe wants 5% off, OK?' });
    expect(asked).toMatchObject({ kind: 'asked', question: { customerId: id } });
  });

  it('keeps notes in the story', async () => {
    const path = `/customers/${idOf('Ruth')}/notes`;
    const page = (await mia.send('POST', path, { words: 'She has a new dog.' })).body;
    expect((page as CustomerPage).story.at(-1)).toMatchObject({
      who: 'You',
      words: 'She has a new dog.',
    });
  });

  it('comes from a file only once', async () => {
    const other = { ...someone, name: 'Max', phone: null, email: 'max@example.com' };
    const samePhone = { ...someone, name: 'Z. Miller', email: null, phone: '1 (212) 555-0199' };
    const customers = [someone, other, samePhone];
    const first = (await mia.send('POST', '/customers/import', { customers })).body;
    expect(first).toEqual({ added: 2, alreadyHere: 1 } satisfies ImportResult);
    const again = (await mia.send('POST', '/customers/import', { customers })).body;
    expect(again).toEqual({ added: 0, alreadyHere: 3 } satisfies ImportResult);
  });

  it('is only for the owner', async () => {
    expect((await sara.send('GET', '/customers')).status).toBe(403);
    expect((await sara.send('GET', '/deals')).status).toBe(403);
    expect((await sara.send('POST', '/customers', someone)).status).toBe(403);
  });
});

describe('a deal', () => {
  it('gets the new price when the rule says yes on the phone', async () => {
    await sayDiscountRule();
    expect(await dealOf('Ruth')).toMatchObject({ amount: 260, price: 260, discount: null });
    await sara.ask({ id: randomUUID(), words: 'Ruth wants 10% off. Can I say yes?' });
    expect(await dealOf('Ruth')).toMatchObject({
      amount: 260,
      price: 234,
      discount: { unit: 'percent', value: 10, isByRule: true },
    });
  });

  it('shows a hard question and takes the price from the answer of the owner', async () => {
    await sayDiscountRule();
    const id = randomUUID();
    const words = 'Daniel wants 15% off. Can I say yes?';
    await sara.ask({ id, words });
    expect(await dealOf('Daniel')).toMatchObject({ price: 320, waitingQuestion: words });
    expect((await mia.waiting())[0]?.deal).toMatchObject({
      title: 'Carpet cleaning',
      amount: 320,
      price: 272,
    });
    const answer = { isYes: true, words: null, message: null };
    await mia.send('POST', `/questions/${id}/answer`, answer);
    expect(await dealOf('Daniel')).toMatchObject({
      price: 272,
      waitingQuestion: null,
      discount: { value: 15, isByRule: false },
    });
  });

  it('turns a lead into a customer when it is won', async () => {
    const clara = await dealOf('Clara');
    expect((await mia.customer(clara.customerId)).kind).toBe('lead');
    expect(await mia.moveDeal(clara.id, 'won')).toMatchObject({
      stage: 'won',
      movedAt: mondayMorning.toISOString(),
    });
    expect(await mia.customer(clara.customerId)).toMatchObject({
      kind: 'customer',
      agreed: [{ text: 'Studio, twice a week, $680' }],
    });
  });

  it('remembers why it was lost, but only while it is lost', async () => {
    const { id } = await dealOf('Noah');
    expect(await mia.moveDeal(id, 'lost', 'He does it himself')).toMatchObject({
      lostBecause: 'He does it himself',
    });
    expect((await mia.moveDeal(id, 'talking', 'old words')).lostBecause).toBeNull();
  });

  it('can be added, changed and removed', async () => {
    const details = {
      customerId: idOf('Hugo'),
      title: 'Oven cleaning',
      amount: 60,
      assignedTo: idOf('Leo'),
    };
    const { id } = (await mia.send('POST', '/deals', details)).body as Deal;
    const changed = await mia.send('PUT', `/deals/${id}`, { ...details, amount: 75 });
    expect(changed.body).toMatchObject({ amount: 75, stage: 'new' });
    expect((await mia.send('DELETE', `/deals/${id}`)).status).toBe(204);
    expect((await mia.deals()).some((deal) => deal.id === id)).toBe(false);
  });
});

describe('a task', () => {
  it('is seen by its person, who can finish it', async () => {
    const details = {
      words: 'Bring the keys back',
      dueAt: '2026-12-14T12:00:00.000Z',
      assignedTo: idOf('Sara'),
      customerId: idOf('Peter'),
    };
    const { id } = (await mia.send('POST', '/tasks', details)).body as Task;
    const own = await sara.tasks();
    expect(own.every(({ assignedTo }) => assignedTo === idOf('Sara'))).toBe(true);
    expect(own.map((task) => task.id)).toContain(id);

    await sara.send('PUT', `/tasks/${id}/done`, { isDone: true });
    const done = (await mia.tasks()).find((task) => task.id === id);
    expect(done?.doneAt).toBe(mondayMorning.toISOString());
  });

  it('of somebody else stays closed', async () => {
    const other = (await mia.tasks()).find(({ assignedTo }) => assignedTo === idOf('Mia'));
    const path = `/tasks/${other?.id ?? ''}`;
    expect((await sara.send('PUT', `${path}/done`, { isDone: true })).status).toBe(404);
    expect((await sara.send('DELETE', path)).status).toBe(403);
  });
});

describe('another company', () => {
  it('cannot see or change anything here', async () => {
    const nora = app.client((await app.client().open('solar')).token);
    const { id, ...deal } = await dealOf('Ruth');
    const { customerId, title, amount } = deal;
    const stage = { stage: 'won', lostBecause: null };
    expect((await nora.send('PUT', `/deals/${id}/stage`, stage)).status).toBe(404);
    expect((await nora.send('PUT', `/customers/${customerId}`, someone)).status).toBe(404);
    const { me } = await nora.company();
    const stolen = { customerId, title, amount, assignedTo: me.id };
    expect((await nora.send('POST', '/deals', stolen)).status).toBe(400);
    await nora.send('DELETE', `/deals/${id}`);
    expect(await dealOf('Ruth')).toMatchObject({ id, stage: 'offer' });
  });
});
