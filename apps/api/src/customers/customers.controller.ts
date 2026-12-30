import {
  amountText,
  limitText,
  type CustomerPage,
  type CustomerSummary,
  type LiveQuestion,
} from '@ask-once/contract';
import { Controller, Get, Inject, NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { customer, member, pastQuestion, topic } from '../db/schema.js';
import { aboutCustomer, liveQuestions } from '../questions/questions.queries.js';

type CustomerRow = typeof customer.$inferSelect;
type PastRow = typeof pastQuestion.$inferSelect;
type People = ReadonlyMap<string, string>;

@OwnerOnly()
@Controller('api/customers')
export class CustomersController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  async all(@Me() { companyId }: SignedIn): Promise<CustomerSummary[]> {
    const [customers, past, live] = await Promise.all([
      this.db
        .select()
        .from(customer)
        .where(eq(customer.companyId, companyId))
        .orderBy(asc(customer.position)),
      this.db
        .select()
        .from(pastQuestion)
        .where(and(eq(pastQuestion.companyId, companyId), eq(pastQuestion.weeksAgo, 1))),
      liveQuestions(this.db, companyId),
    ]);
    return customers.map((row) =>
      summary(
        row,
        past.filter(({ customerId }) => customerId === row.id),
        live.filter(({ customerId }) => customerId === row.id),
      ),
    );
  }

  @Get(':id')
  async one(
    @Me() { companyId }: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CustomerPage> {
    const [row] = await this.db
      .select()
      .from(customer)
      .where(and(eq(customer.id, id), eq(customer.companyId, companyId)));
    if (!row) {
      throw new NotFoundException('We do not know this customer.');
    }
    const [past, live, people, topics] = await Promise.all([
      this.db
        .select()
        .from(pastQuestion)
        .where(eq(pastQuestion.customerId, id))
        .orderBy(asc(pastQuestion.askedAt)),
      liveQuestions(this.db, companyId, aboutCustomer(id)),
      this.namesIn(companyId),
      this.db.select().from(topic).where(eq(topic.companyId, companyId)),
    ]);
    const lastWeek = past.filter(({ weeksAgo }) => weeksAgo === 1);
    const oldestFirst = live.toReversed();
    const questionOf = new Map(topics.map((known) => [known.id, known.question]));
    return {
      ...summary(row, lastWeek, live),
      agreed: [...row.agreed, ...oldestFirst.flatMap((asked) => agreedPoint(asked, questionOf))],
      open: [...oldestFirst.flatMap(openPoint), ...row.open],
      story: [
        ...lastWeek.flatMap((asked) => pastStory(asked, people)),
        ...oldestFirst.flatMap((asked) => liveStory(asked, people)),
      ].sort((a, b) => a.at.localeCompare(b.at)),
    };
  }

  private async namesIn(companyId: string): Promise<People> {
    const members = await this.db
      .select({ id: member.id, name: member.name })
      .from(member)
      .where(eq(member.companyId, companyId));
    return new Map(members.map(({ id, name }) => [id, name]));
  }
}

function summary(
  { id, name, about, since, open }: CustomerRow,
  lastWeek: readonly PastRow[],
  live: readonly LiveQuestion[],
): CustomerSummary {
  return {
    id,
    name,
    about,
    since: since.toISOString(),
    waitedMs: lastWeek.reduce(
      (sum, { askedAt, answeredAt }) => sum + answeredAt.getTime() - askedAt.getTime(),
      0,
    ),
    openForOwner:
      open.filter(({ waitingFor }) => waitingFor === 'owner').length +
      live.filter((asked) => !asked.answer && asked.reason !== 'personDecides').length,
  };
}

function agreedPoint(
  { answer, amount, limit, topicId }: LiveQuestion,
  questionOf: ReadonlyMap<string, string>,
): CustomerPage['agreed'] {
  if (!answer?.isYes || !limit || amount === null || topicId === null) {
    return [];
  }
  const proof = answer.proof
    ? `Rule of ${answer.proof.setBy}: ${limitText(limit).toLowerCase()}`
    : `${answer.by} said yes`;
  return [
    { text: `${questionOf.get(topicId) ?? ''} Yes, ${amountText(limit.unit, amount)}`, proof },
  ];
}

function openPoint({
  answer,
  words,
  askedAt,
  reason,
  message,
}: LiveQuestion): CustomerPage['open'] {
  if (!answer) {
    return [
      { text: words, waitingFor: reason === 'personDecides' ? 'team' : 'owner', since: askedAt },
    ];
  }
  return message && !answer.isYes
    ? [{ text: message.words, waitingFor: 'customer', since: message.at }]
    : [];
}

function pastStory(
  { askedAt, answeredAt, askedBy, words, answer }: PastRow,
  people: People,
): CustomerPage['story'] {
  return [
    {
      at: askedAt.toISOString(),
      who: `${people.get(askedBy) ?? ''} asked you`,
      words,
      isRule: false,
    },
    { at: answeredAt.toISOString(), who: 'You', words: answer, isRule: false },
  ];
}

function liveStory(
  { askedAt, askedBy, words, answer, message }: LiveQuestion,
  people: People,
): CustomerPage['story'] {
  return [
    { at: askedAt, who: people.get(askedBy) ?? '', words, isRule: false },
    ...(answer
      ? [
          {
            at: answer.at,
            who: answer.proof ? 'Your rule' : answer.by,
            words: answer.words ?? (answer.isYes ? 'Yes, you can.' : 'No.'),
            isRule: answer.proof !== null,
          },
        ]
      : []),
    ...(message
      ? [{ at: message.at, who: 'To the customer', words: message.words, isRule: false }]
      : []),
  ];
}
