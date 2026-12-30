import type { Email } from '@ask-once/contract';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { email } from '../db/schema.js';
import {
  addCustomer,
  emailTo,
  startOwnCompany,
  type Client,
  type OwnCompany,
} from '../testing/own-company.js';
import { mondayMorning } from '../testing/start-app.js';

let own: OwnCompany;
let owner: Client;

beforeAll(async () => {
  own = await startOwnCompany();
});

afterAll(() => own.close());

beforeEach(async () => {
  owner = await own.begin();
});

describe('sending email', () => {
  it('sends one real email and shows it with the customer', async () => {
    expect((await own.connectGmail(owner)).status).toBe(200);
    expect((await owner.company()).mailbox).toEqual({
      address: own.google.person.email,
      works: true,
    });
    const hana = await addCustomer(owner);
    const request = emailTo(hana, { subject: 'Grüße, Žofia 👋 '.repeat(8) });
    const sent = await owner.read<Email>('POST', '/emails', request);
    expect(sent.state).toBe('sent');
    expect(own.google.sent).toEqual([
      {
        from: `Mia’s company <${own.google.person.email}>`,
        to: 'hana@example.com',
        subject: request.subject.trim(),
        words: 'Hi Hana,\r\nwe come at 9.',
      },
    ]);
    const page = await owner.customer(hana.id);
    expect(page.emails).toMatchObject([{ state: 'sent', by: 'Mia' }]);
    expect(page.story.at(-1)?.who).toBe('Email sent by Mia');
  });

  it('sends once when the same email comes many times', async () => {
    await own.connectGmail(owner);
    const request = emailTo(await addCustomer(owner));
    const answers = await Promise.all(
      Array.from({ length: 6 }, () => owner.send('POST', '/emails', request)),
    );
    expect(own.google.sent).toHaveLength(1);
    expect(answers.some(({ status }) => status === 200)).toBe(true);
    expect((await owner.read<Email>('POST', '/emails', request)).state).toBe('sent');
    expect(own.google.sent).toHaveLength(1);
  });

  it('never says that a changed text is sent when the first one went out', async () => {
    await own.connectGmail(owner);
    const request = emailTo(await addCustomer(owner));
    await owner.read<Email>('POST', '/emails', request);
    const changed = await owner.send('POST', '/emails', { ...request, words: 'Hi, 10% off.' });
    expect(changed.status).toBe(409);
    expect(own.google.sent).toHaveLength(1);
  });

  it('says that nobody knows when an email never came back', async () => {
    await own.connectGmail(owner);
    const hana = await addCustomer(owner);
    const { id } = await owner.read<Email>('POST', '/emails', emailTo(hana));
    await own.app.database.update(email).set({ state: 'sending' }).where(eq(email.id, id));
    expect((await owner.customer(hana.id)).emails).toMatchObject([{ state: 'sending' }]);
    own.app.setTime(new Date(mondayMorning.getTime() + 2 * 60_000));
    expect((await owner.customer(hana.id)).emails).toMatchObject([
      { state: 'unclear', problem: /do not know/ },
    ]);
  });

  it('never sends for an example company, a worker or a stranger', async () => {
    const example = own.app.client((await own.app.client().open('cleaning')).token);
    const [maria] = await example.customers();
    const page = await example.customer(maria?.id ?? '');
    expect(page.notSent).toEqual([]);
    expect((await example.send('POST', '/emails', emailTo(page))).status).toBe(403);
    expect((await example.send('POST', '/google/mailbox')).status).toBe(403);

    await own.connectGmail(owner);
    const request = emailTo(await addCustomer(owner));
    const { client: sara } = await own.addWorker(owner, 'Sara');
    expect((await sara.send('POST', '/emails', request)).status).toBe(403);
    expect((await own.app.client().send('POST', '/emails', request)).status).toBe(401);

    own.google.person = { sub: 'stranger', email: 'stranger@example.com', given_name: 'Max' };
    const stranger = await own.signIn();
    await own.connectGmail(stranger);
    expect((await stranger.send('POST', '/emails', request)).status).toBe(409);
    expect(own.google.sent).toEqual([]);
  });

  it('refuses an address that is not the one of the customer', async () => {
    await own.connectGmail(owner);
    const hana = await addCustomer(owner);
    const wrong = emailTo(hana, { to: 'somebody@example.com' });
    expect((await owner.send('POST', '/emails', wrong)).status).toBe(409);
    const twoLines = emailTo(hana, { subject: 'Hello\r\nBcc: other@example.com' });
    await owner.read<Email>('POST', '/emails', twoLines);
    expect(own.google.sent).toHaveLength(1);
    expect(own.google.sent[0]?.to).toBe('hana@example.com');
  });

  it('says honestly when it was not sent or when nobody knows', async () => {
    await own.connectGmail(owner);
    const hana = await addCustomer(owner);
    own.google.sendAnswer = 'failed';
    const failed = await owner.read<Email>('POST', '/emails', emailTo(hana));
    expect(failed).toMatchObject({ state: 'failed', problem: /not sent/ });
    own.google.sendAnswer = 'broken';
    const unclear = await owner.read<Email>('POST', '/emails', emailTo(hana));
    expect(unclear.state).toBe('unclear');
    own.google.sendAnswer = 'refused';
    const refused = await owner.read<Email>('POST', '/emails', emailTo(hana));
    expect(refused.state).toBe('failed');
    expect((await owner.company()).mailbox?.works).toBe(false);
    expect((await owner.send('POST', '/emails', emailTo(hana))).status).toBe(409);

    own.google.sendAnswer = 'sent';
    await own.connectGmail(owner);
    expect((await owner.company()).mailbox?.works).toBe(true);
  });

  it('does not connect when the box for sending was not ticked', async () => {
    own.google.allowsSending = false;
    const answer = await own.connectGmail(owner);
    expect(answer.status).toBe(400);
    expect((await owner.company()).mailbox).toBeNull();
  });

  it('gives the key back to Google when Gmail is disconnected', async () => {
    await own.connectGmail(owner);
    const before = own.google.revoked.length;
    expect((await owner.send('DELETE', '/mailbox')).status).toBe(204);
    expect(own.google.revoked).toHaveLength(before + 1);
    expect((await owner.company()).mailbox).toBeNull();
  });
});
