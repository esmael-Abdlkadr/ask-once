import type { Deciders, Limit, Measure } from '@ask-once/contract';
import { sql } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid().primaryKey().defaultRandom();
const moment = () => timestamp({ withTimezone: true });
const companyId = () =>
  uuid()
    .notNull()
    .references(() => company.id, { onDelete: 'cascade' });

export const account = pgTable('account', {
  id: id(),
  googleId: text().notNull().unique(),
  email: text().notNull(),
  createdAt: moment().notNull(),
});

export const company = pgTable('company', {
  id: id(),
  isExample: boolean().notNull().default(true),
  name: text().notNull(),
  trade: text().notNull(),
  timeZone: text().notNull(),
  lastWeekStartsAt: moment().notNull(),
  createdAt: moment().notNull(),
});

export const member = pgTable(
  'member',
  {
    id: id(),
    companyId: companyId(),
    name: text().notNull(),
    title: text().notNull(),
    role: text({ enum: ['owner', 'worker'] }).notNull(),
    position: integer().notNull(),
    joinCode: text().notNull().unique(),
    accountId: uuid()
      .unique()
      .references(() => account.id, { onDelete: 'set null' }),
    leftAt: moment(),
  },
  (table) => [index().on(table.companyId)],
);

export const session = pgTable('session', {
  tokenHash: text().primaryKey(),
  memberId: uuid()
    .notNull()
    .references(() => member.id, { onDelete: 'cascade' }),
  createdAt: moment().notNull(),
});

export type OpenPoint = { text: string; waitingFor: 'owner' | 'customer'; since: string };
export type AgreedPoint = { text: string; proof: string };

export const customer = pgTable(
  'customer',
  {
    id: id(),
    companyId: companyId(),
    name: text().notNull(),
    about: text().notNull(),
    kind: text({ enum: ['lead', 'customer'] })
      .notNull()
      .default('customer'),
    phone: text(),
    email: text(),
    address: text(),
    archivedAt: moment(),
    since: moment().notNull(),
    position: integer().notNull(),
    agreed: jsonb().$type<AgreedPoint[]>().notNull(),
    open: jsonb().$type<OpenPoint[]>().notNull(),
  },
  (table) => [index().on(table.companyId)],
);

export const deal = pgTable(
  'deal',
  {
    id: id(),
    companyId: companyId(),
    customerId: uuid()
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    amount: integer().notNull(),
    stage: text({ enum: ['new', 'talking', 'offer', 'won', 'lost'] }).notNull(),
    assignedTo: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    lostBecause: text(),
    createdAt: moment().notNull(),
    movedAt: moment().notNull(),
  },
  (table) => [index().on(table.companyId), index().on(table.customerId)],
);

export const task = pgTable(
  'task',
  {
    id: id(),
    companyId: companyId(),
    customerId: uuid().references(() => customer.id, { onDelete: 'cascade' }),
    words: text().notNull(),
    dueAt: moment().notNull(),
    assignedTo: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    createdAt: moment().notNull(),
    doneAt: moment(),
  },
  (table) => [index().on(table.companyId, table.dueAt)],
);

export const note = pgTable(
  'note',
  {
    id: id(),
    companyId: companyId(),
    customerId: uuid()
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    writtenBy: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    words: text().notNull(),
    writtenAt: moment().notNull(),
  },
  (table) => [index().on(table.customerId)],
);

export const topic = pgTable(
  'topic',
  {
    id: id(),
    companyId: companyId(),
    question: text().notNull(),
    measure: jsonb().$type<Measure>(),
    keywords: jsonb().$type<string[]>().notNull(),
    sayThis: text(),
    position: integer().notNull(),
  },
  (table) => [index().on(table.companyId)],
);

export const pastQuestion = pgTable(
  'past_question',
  {
    id: id(),
    companyId: companyId(),
    customerId: uuid()
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    topicId: uuid().references(() => topic.id, { onDelete: 'cascade' }),
    askedBy: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    weeksAgo: integer().notNull(),
    amount: doublePrecision(),
    askedAt: moment().notNull(),
    answeredAt: moment().notNull(),
    words: text().notNull(),
    answer: text().notNull(),
  },
  (table) => [index().on(table.companyId, table.weeksAgo)],
);

export const rule = pgTable(
  'rule',
  {
    id: id(),
    companyId: companyId(),
    topicId: uuid()
      .notNull()
      .references(() => topic.id, { onDelete: 'cascade' }),
    customerId: uuid().references(() => customer.id, { onDelete: 'cascade' }),
    version: integer().notNull(),
    limit: jsonb().$type<Limit>(),
    answer: text(),
    deciders: jsonb().$type<Deciders>().notNull(),
    spoken: text().notNull(),
    learnedFrom: integer().notNull(),
    setBy: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    validUntil: moment().notNull(),
    createdAt: moment().notNull(),
    endedAt: moment(),
  },
  (table) => [
    index().on(table.companyId),
    uniqueIndex('one_rule_that_is_on')
      .on(table.topicId, sql`coalesce(${table.customerId}, '00000000-0000-0000-0000-000000000000')`)
      .where(sql`${table.endedAt} is null`),
  ],
);

export const question = pgTable(
  'question',
  {
    id: uuid().primaryKey(),
    companyId: companyId(),
    customerId: uuid().references(() => customer.id, { onDelete: 'cascade' }),
    topicId: uuid().references(() => topic.id, { onDelete: 'cascade' }),
    dealId: uuid().references(() => deal.id, { onDelete: 'set null' }),
    askedBy: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    words: text().notNull(),
    amount: doublePrecision(),
    askedAt: moment().notNull(),
    ruleId: uuid().references(() => rule.id, { onDelete: 'cascade' }),
    reason: text({
      enum: [
        'noRule',
        'ruleEnded',
        'rulesDisagree',
        'amountUnclear',
        'outsideLimit',
        'personDecides',
      ],
    }),
    waitsFor: jsonb().$type<string[]>().notNull(),
  },
  (table) => [index().on(table.companyId, table.askedAt)],
);

export const answer = pgTable('answer', {
  questionId: uuid()
    .primaryKey()
    .references(() => question.id, { onDelete: 'cascade' }),
  isYes: boolean().notNull(),
  words: text(),
  givenBy: uuid().references(() => member.id, { onDelete: 'cascade' }),
  ruleId: uuid().references(() => rule.id, { onDelete: 'cascade' }),
  givenAt: moment().notNull(),
});

export const message = pgTable('message', {
  questionId: uuid()
    .primaryKey()
    .references(() => question.id, { onDelete: 'cascade' }),
  writtenBy: uuid()
    .notNull()
    .references(() => member.id, { onDelete: 'cascade' }),
  words: text().notNull(),
  writtenAt: moment().notNull(),
});

export const mailbox = pgTable('mailbox', {
  companyId: companyId().primaryKey(),
  address: text().notNull(),
  lockedKey: text().notNull(),
  connectedAt: moment().notNull(),
  brokenAt: moment(),
});

export const email = pgTable(
  'email',
  {
    id: uuid().primaryKey(),
    companyId: companyId(),
    customerId: uuid()
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    questionId: uuid().references(() => question.id, { onDelete: 'cascade' }),
    writtenBy: uuid()
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    to: text().notNull(),
    subject: text().notNull(),
    words: text().notNull(),
    state: text({ enum: ['sending', 'sent', 'failed', 'unclear'] }).notNull(),
    problem: text(),
    writtenAt: moment().notNull(),
  },
  (table) => [
    index().on(table.companyId, table.writtenAt),
    index().on(table.customerId),
    uniqueIndex('one_email_for_a_question')
      .on(table.questionId)
      .where(sql`${table.state} <> 'failed'`),
  ],
);
