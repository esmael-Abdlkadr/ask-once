import type {
  AskResult,
  Company,
  CustomerPage,
  CustomerSummary,
  Deal,
  ExampleKey,
  Invite,
  LiveQuestion,
  Rule,
  RuleDraft,
  Session,
  Stage,
  Task,
  TurnOnRule,
} from '@ask-once/contract';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../app.module.js';
import { CLOCK } from '../clock.js';
import type { Database } from '../db/database.js';
import { DATABASE, OPEN_DATABASE } from '../db/db.module.js';
import { openBuiltIn } from '../db/built-in.js';
import { GOOGLE_SETUP, type GoogleSetup } from '../google/google-setup.js';
import { LANGUAGE_MODEL } from '../reading/language-model.js';

export const mondayMorning = new Date('2026-12-14T06:41:00Z');
export const timeZone = 'Africa/Addis_Ababa';

export async function startApp(setup: GoogleSetup | null = null) {
  let now = mondayMorning;
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(OPEN_DATABASE)
    .useValue(await openBuiltIn())
    .overrideProvider(CLOCK)
    .useValue(() => now)
    .overrideProvider(GOOGLE_SETUP)
    .useValue(setup)
    .overrideProvider(LANGUAGE_MODEL)
    .useValue(null)
    .compile();
  module.useLogger(false);
  const app: INestApplication = module.createNestApplication();
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();

  const client = (token = '') => {
    let cookie = '';
    async function send(method: string, path: string, body?: unknown) {
      const response = await fetch(`${url}/api${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', cookie },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      cookie = response.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
      const text = await response.text();
      return { status: response.status, body: text === '' ? null : (JSON.parse(text) as unknown) };
    }
    async function read<Output>(method: string, path: string, body?: unknown): Promise<Output> {
      const reply = await send(method, path, body);
      if (reply.status >= 400) {
        throw new Error(`${method} ${path}: ${reply.status} ${JSON.stringify(reply.body)}`);
      }
      return reply.body as Output;
    }
    return {
      send,
      read,
      open: (example: ExampleKey) => read<Session>('POST', '/companies', { example, timeZone }),
      join: (code: string) => read<Session>('POST', '/sessions', { code }),
      company: () => read<Company>('GET', '/company'),
      invites: () => read<Invite[]>('GET', '/invites'),
      readRule: (about: TurnOnRule['about'], spoken: string) =>
        read<RuleDraft>('POST', '/rules/read', { about, spoken }),
      turnOn: (rule: TurnOnRule) => read<Rule>('POST', '/rules', rule),
      ask: (body: unknown) => read<AskResult>('POST', '/questions', body),
      waiting: () => read<LiveQuestion[]>('GET', '/questions/waiting'),
      customer: (id: string) => read<CustomerPage>('GET', `/customers/${id}`),
      customers: () => read<CustomerSummary[]>('GET', '/customers'),
      deals: () => read<Deal[]>('GET', '/deals'),
      moveDeal: (id: string, stage: Stage, lostBecause: string | null = null) =>
        read<Deal>('PUT', `/deals/${id}/stage`, { stage, lostBecause }),
      tasks: () => read<Task[]>('GET', '/tasks'),
    };
  };

  return {
    client,
    database: module.get<Database>(DATABASE),
    close: () => app.close(),
    setTime: (time: Date) => {
      now = time;
    },
  };
}
