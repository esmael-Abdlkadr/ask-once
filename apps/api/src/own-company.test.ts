import { randomUUID } from 'node:crypto';
import type { Email, GooglePage, Week } from '@ask-once/contract';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { company } from './db/schema.js';
import {
  addCustomer,
  ask,
  dayMs,
  emailTo,
  startOwnCompany,
  turnOnDiscount,
  type Client,
  type OwnCompany,
} from './testing/own-company.js';
import { mondayMorning, timeZone } from './testing/start-app.js';

let own: OwnCompany;
let owner: Client;

beforeAll(async () => {
  own = await startOwnCompany();
});

afterAll(() => own.close());

beforeEach(async () => {
  owner = await own.begin();
});

describe('signing in with Google', () => {
  it('makes a private company once and opens the same one again', async () => {
    const mine = await owner.company();
    expect(mine).toMatchObject({ isExample: false, name: 'Mia’s company', mailbox: null });
    expect(mine.customers).toEqual([]);
    expect(mine.members).toMatchObject([{ name: 'Mia', role: 'owner', hasLeft: false }]);

    await addCustomer(owner);
    const again = await own.signInAnswer();
    expect(again.isNew).toBe(false);
    const company = await own.app.client(again.session.token).company();
    expect(company.customers.map(({ name }) => name)).toEqual(['Hana']);
  });

  it('refuses a wrong state, a used code, another browser and a late answer', async () => {
    const visitor = own.app.client();
    const { url } = await visitor.read<GooglePage>('POST', '/google/sign-in', { timeZone });
    const answer = own.google.allow(url);
    const wrong = await visitor.send('POST', '/google/return', { ...answer, state: 'x' });
    expect(wrong.status).toBe(400);

    const next = await visitor.read<GooglePage>('POST', '/google/sign-in', { timeZone });
    const good = own.google.allow(next.url);
    expect((await own.app.client().send('POST', '/google/return', good)).status).toBe(400);
    expect((await visitor.send('POST', '/google/return', good)).status).toBe(200);
    expect((await visitor.send('POST', '/google/return', good)).status).toBe(400);

    const late = await visitor.read<GooglePage>('POST', '/google/sign-in', { timeZone });
    own.app.setTime(new Date(mondayMorning.getTime() + 11 * 60_000));
    expect((await visitor.send('POST', '/google/return', own.google.allow(late.url))).status).toBe(
      400,
    );
  });

  it('refuses a Google answer for another app', async () => {
    own.google.now = () => new Date(mondayMorning.getTime() - 2 * 3_600_000);
    await expect(own.signInAnswer()).rejects.toThrow('400');
  });

  it('signs out everywhere, and a session ends after 30 days', async () => {
    const phone = await own.signIn();
    const other = await own.begin();
    expect((await owner.send('DELETE', '/session')).status).toBe(204);
    expect((await owner.send('GET', '/company')).status).toBe(401);
    expect((await phone.send('GET', '/company')).status).toBe(401);
    expect((await other.send('GET', '/company')).status).toBe(200);
    own.app.setTime(new Date(mondayMorning.getTime() + 31 * dayMs));
    expect((await other.send('GET', '/company')).status).toBe(401);
  });

  it('keeps a private company when old examples are removed', async () => {
    const { session } = await own.signInAnswer();
    const example = await own.app.client().open('cleaning');
    own.app.setTime(new Date(mondayMorning.getTime() + 29 * dayMs));
    const fresh = own.app.client((await signInLater()).session.token);
    own.app.setTime(new Date(mondayMorning.getTime() + 45 * dayMs));
    await own.app.client().open('cleaning');
    expect((await own.app.client(example.token).send('GET', '/company')).status).toBe(401);
    expect((await fresh.company()).me.id).toBe(session.member.id);
  });

  it('keeps a private company even when an older version removes old companies', async () => {
    const example = await own.app.client().open('cleaning');
    const mine = (await owner.company()).name;
    await own.app.database.delete(company);
    expect((await owner.company()).name).toBe(mine);
    expect((await own.app.client(example.token).send('GET', '/company')).status).toBe(401);
  });
});

async function signInLater() {
  own.google.now = () => new Date(mondayMorning.getTime() + 29 * dayMs);
  return own.signInAnswer();
}

describe('a real team', () => {
  it('lets a code work only once, and a person who left cannot come in', async () => {
    const { client: sara, code, id } = await own.addWorker(owner, 'Sara');
    expect((await own.app.client().send('POST', '/sessions', { code })).status).toBe(404);
    const seen = await sara.company();
    expect(seen.mailbox).toBeNull();
    expect((await owner.send('DELETE', `/members/${id}`)).status).toBe(204);
    expect((await sara.send('GET', '/company')).status).toBe(401);
    expect((await owner.invites()).map(({ memberId }) => memberId)).not.toContain(id);
    expect((await owner.company()).members.find((one) => one.id === id)?.hasLeft).toBe(true);
  });

  it('hides customer addresses from the team', async () => {
    await addCustomer(owner);
    const { client: sara } = await own.addWorker(owner, 'Sara');
    expect((await sara.company()).customers).toMatchObject([{ name: 'Hana', email: null }]);
  });

  it('gives waiting questions and open tasks to the owner when the only decider leaves', async () => {
    const { id: saraId } = await own.addWorker(owner, 'Sara');
    const { client: leo } = await own.addWorker(owner, 'Leo');
    await addCustomer(owner);
    await turnOnDiscount(owner, await owner.company(), { kind: 'people', memberIds: [saraId] });
    await ask(leo, 'Can Hana get 10% off?');
    expect((await owner.customers())[0]?.openForOwner).toBe(0);
    await owner.read('POST', '/tasks', {
      words: 'Call Hana',
      dueAt: mondayMorning.toISOString(),
      assignedTo: saraId,
      customerId: null,
    });
    expect(await owner.waiting()).toHaveLength(0);
    await owner.send('DELETE', `/members/${saraId}`);
    expect(await owner.waiting()).toHaveLength(1);
    expect((await owner.customers())[0]?.openForOwner).toBe(1);
    const { me } = await owner.company();
    expect(await owner.tasks()).toMatchObject([{ words: 'Call Hana', assignedTo: me.id }]);
    await ask(leo, 'Can Hana get 9% off?');
    expect(await owner.waiting()).toHaveLength(2);
  });

  it('changes the name of an own company, never of an example', async () => {
    const details = { name: 'Hill Cleaning', trade: 'Cleaning' };
    expect((await owner.send('PUT', '/company', details)).status).toBe(204);
    expect(await owner.company()).toMatchObject(details);
    const example = own.app.client((await own.app.client().open('cleaning')).token);
    expect((await example.send('PUT', '/company', details)).status).toBe(403);
  });
});

describe('real questions', () => {
  it('fill last week, and a message of the team is sent only by the owner', async () => {
    await own.connectGmail(owner);
    const hana = await addCustomer(owner);
    const { client: leo } = await own.addWorker(owner, 'Leo');
    expect(await owner.read<Week[]>('GET', '/weeks')).toMatchObject([
      { startsAt: '2026-12-06T21:00:00.000Z', days: 7, questions: [] },
      { startsAt: '2026-11-29T21:00:00.000Z', days: 7, questions: [] },
    ]);
    const id = await ask(leo, 'Can Hana get 10% off?');
    own.app.setTime(new Date(mondayMorning.getTime() + 2 * 3_600_000));
    await owner.send('POST', `/questions/${id}/answer`, {
      isYes: true,
      words: null,
      message: null,
    });
    await leo.send('POST', `/questions/${id}/message`, { words: 'Hi Hana, 10% is fine.' });

    const page = await owner.customer(hana.id);
    expect(page.notSent).toEqual([{ questionId: id, by: 'Leo', words: 'Hi Hana, 10% is fine.' }]);
    expect(own.google.sent).toEqual([]);
    const request = emailTo(hana, { questionId: id, words: 'Hi Hana, 10% is fine.' });
    await owner.read<Email>('POST', '/emails', request);
    expect((await owner.customer(hana.id)).notSent).toEqual([]);
    const second = await owner.send('POST', '/emails', { ...request, id: randomUUID() });
    expect(second.status).toBe(409);
    expect(own.google.sent).toHaveLength(1);

    own.app.setTime(new Date(mondayMorning.getTime() + 7 * dayMs));
    const [lastWeek] = await owner.read<Week[]>('GET', '/weeks');
    expect(lastWeek?.questions).toMatchObject([{ words: 'Can Hana get 10% off?', answer: 'Yes.' }]);
    const [summary] = await owner.customers();
    expect(summary?.waitedMs).toBe(2 * 3_600_000);
  });
});
