import { randomBytes, randomUUID } from 'node:crypto';
import type { Company, CustomerPage, GooglePage, GoogleResult } from '@ask-once/contract';
import { googleSetup } from '../google/google-setup.js';
import { readSettings } from '../settings.js';
import { PretendGoogle, pretendClient } from './pretend-google.js';
import { mondayMorning, startApp, timeZone } from './start-app.js';

export type OwnCompany = Awaited<ReturnType<typeof startOwnCompany>>;
export type Client = ReturnType<Awaited<ReturnType<typeof startApp>>['client']>;

export const dayMs = 24 * 60 * 60 * 1000;

export async function startOwnCompany() {
  const google = new PretendGoogle();
  let people = 2000;
  const app = await startApp(
    googleSetup(
      readSettings({
        GOOGLE_CLIENT_ID: pretendClient.id,
        GOOGLE_CLIENT_SECRET: pretendClient.secret,
        SECRET_KEY: randomBytes(32).toString('base64'),
        PRETEND_GOOGLE_URL: await google.listen(),
      }),
    ),
  );

  async function signInAnswer(): Promise<Extract<GoogleResult, { kind: 'signedIn' }>> {
    const visitor = app.client();
    const { url } = await visitor.read<GooglePage>('POST', '/google/sign-in', { timeZone });
    const result = await visitor.read<GoogleResult>('POST', '/google/return', google.allow(url));
    if (result.kind !== 'signedIn') {
      throw new Error('Nobody signed in.');
    }
    return result;
  }

  async function signIn() {
    return app.client((await signInAnswer()).session.token);
  }

  return {
    app,
    google,
    signIn,
    signInAnswer,
    begin() {
      app.setTime(mondayMorning);
      google.now = () => mondayMorning;
      google.sent.length = 0;
      google.allowsSending = true;
      google.sendAnswer = 'sent';
      people += 1;
      google.person = { sub: `${people}`, email: `mia${people}@example.com`, given_name: 'Mia' };
      return signIn();
    },
    async connectGmail(client: Client) {
      const { url } = await client.read<GooglePage>('POST', '/google/mailbox');
      return client.send('POST', '/google/return', google.allow(url));
    },
    async addWorker(owner: Client, name: string) {
      await owner.send('POST', '/members', { name, title: 'Cleaner' });
      const id = (await owner.company()).members.find((one) => one.name === name)?.id ?? '';
      const code = (await owner.invites()).find(({ memberId }) => memberId === id)?.code ?? '';
      return { id, code, client: app.client((await app.client().join(code)).token) };
    },
    close() {
      google.close();
      return app.close();
    },
  };
}

export function addCustomer(owner: Client, name = 'Hana'): Promise<CustomerPage> {
  return owner.read<CustomerPage>('POST', '/customers', {
    name,
    about: '',
    kind: 'customer',
    phone: null,
    email: `${name.toLowerCase()}@example.com`,
    address: null,
  });
}

export function emailTo({ id, email }: CustomerPage, changes: object = {}) {
  return {
    id: randomUUID(),
    customerId: id,
    questionId: null,
    to: email,
    subject: 'Your visit on Friday',
    words: 'Hi Hana,\nwe come at 9.',
    ...changes,
  };
}

export async function turnOnDiscount(
  owner: Client,
  company: Company,
  deciders: object,
): Promise<void> {
  const topicId = company.topics.find(({ question }) => question.includes('discount'))?.id ?? '';
  await owner.read('POST', '/rules', {
    about: { kind: 'topic', topicId },
    customerId: null,
    limit: { unit: 'percent', bound: 'atMost', value: 10 },
    answer: null,
    deciders,
    spoken: 'Up to 10% is fine.',
    validUntil: new Date(mondayMorning.getTime() + 90 * dayMs).toISOString(),
  });
}

export async function ask(client: Client, words: string): Promise<string> {
  const id = randomUUID();
  const result = await client.ask({ id, words });
  if (result.kind !== 'asked') {
    throw new Error(`We still need the ${result.missing}`);
  }
  return id;
}
