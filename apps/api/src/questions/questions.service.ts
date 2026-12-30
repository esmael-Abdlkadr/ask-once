import {
  engineRule,
  type Answer,
  type Ask,
  type AskResult,
  type LiveQuestion,
  type Message,
} from '@ask-once/contract';
import { decide, type Outcome } from '@ask-once/engine';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, inArray, isNull, type SQL } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { answer, customer, member, message, question, topic } from '../db/schema.js';
import { onlyOpenDeal } from '../deals/deals.queries.js';
import { Reader } from '../reading/reader.js';
import { lockRulesThatAreOn, ruleView, rulesThatAreOn } from '../rules/rules.queries.js';
import { askedBy, liveQuestions, waitsFor, withId } from './questions.queries.js';

@Injectable()
export class QuestionsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Reader) private readonly reader: Reader,
  ) {}

  async ask(me: SignedIn, request: Ask): Promise<AskResult> {
    const known = await this.find(me, request.id);
    if (known) {
      return { kind: 'asked', question: known };
    }
    const { id, words } = request;
    const read = await this.understand(me, request);
    if (read.customerId === null && request.customerId === undefined) {
      return { kind: 'needsDetail', missing: 'customer', ...read };
    }
    const rules = (await rulesThatAreOn(this.db, me.companyId)).map(ruleView).map(engineRule);
    const asked = { ...read, askedBy: me.id, askedAt: this.clock().getTime() };
    const first = decide(asked, rules);
    if (first.kind === 'asksOwner' && first.reason === 'amountUnclear') {
      return { kind: 'needsDetail', missing: 'amount', ...read };
    }
    await this.save(me, { id, words, ...read });
    return { kind: 'asked', question: await this.get(me, id) };
  }

  async answer(
    me: SignedIn,
    id: string,
    { isYes, words, message: text }: Answer,
  ): Promise<LiveQuestion> {
    const found = await this.get(me, id);
    if (found.answer) {
      throw new ConflictException(`${found.answer.by} already answered this.`);
    }
    if (!found.waitsFor.includes(me.id)) {
      throw new ForbiddenException('This question is for somebody else.');
    }
    const now = this.clock();
    await this.db.transaction(async (tx) => {
      const saved = await tx
        .insert(answer)
        .values({ questionId: id, isYes, words, givenBy: me.id, givenAt: now })
        .onConflictDoNothing()
        .returning({ id: answer.questionId });
      if (saved.length === 0) {
        throw new ConflictException('Somebody already answered this.');
      }
      if (text !== null) {
        await tx
          .insert(message)
          .values({ questionId: id, writtenBy: me.id, words: text, writtenAt: now })
          .onConflictDoNothing();
      }
    });
    return this.get(me, id);
  }

  async write(me: SignedIn, id: string, { words }: Message): Promise<LiveQuestion> {
    const found = await this.get(me, id);
    if (found.askedBy !== me.id && me.role !== 'owner') {
      throw new ForbiddenException('This question is from somebody else.');
    }
    if (!found.answer || !found.customerId) {
      throw new BadRequestException('First we need an answer and a customer.');
    }
    const saved = await this.db
      .insert(message)
      .values({ questionId: id, writtenBy: me.id, words, writtenAt: this.clock() })
      .onConflictDoNothing()
      .returning({ id: message.questionId });
    if (saved.length === 0) {
      throw new ConflictException('This message is already saved.');
    }
    return this.get(me, id);
  }

  waitingFor(me: SignedIn): Promise<LiveQuestion[]> {
    return liveQuestions(this.db, me.companyId, waitsFor(me.id));
  }

  askedBy(me: SignedIn): Promise<LiveQuestion[]> {
    return liveQuestions(this.db, me.companyId, askedBy(me.id));
  }

  async get(me: SignedIn, id: string): Promise<LiveQuestion> {
    const found = await this.find(me, id);
    if (!found) {
      throw new NotFoundException('We do not know this question.');
    }
    return found;
  }

  private async find({ companyId }: SignedIn, id: string): Promise<LiveQuestion | undefined> {
    const [found] = await liveQuestions(this.db, companyId, withId(id));
    return found;
  }

  private async understand({ companyId }: SignedIn, request: Ask) {
    const [topics, customers] = await Promise.all([
      this.db
        .select()
        .from(topic)
        .where(eq(topic.companyId, companyId))
        .orderBy(asc(topic.position)),
      this.db
        .select({ id: customer.id, name: customer.name })
        .from(customer)
        .where(and(eq(customer.companyId, companyId), isNull(customer.archivedAt))),
    ]);
    if (request.customerId && !customers.some(({ id }) => id === request.customerId)) {
      throw new BadRequestException('We do not know this customer.');
    }
    const read = await this.reader.question(request.words, topics, customers);
    return {
      topicId: read.topicId,
      customerId: request.customerId ?? read.customerId,
      amount: request.amount ?? read.amount,
    };
  }

  private async save(
    me: SignedIn,
    asked: Pick<Ask, 'id' | 'words'> & {
      customerId: string | null;
      topicId: string | null;
      amount: number | null;
    },
  ): Promise<void> {
    const now = this.clock();
    await this.db.transaction(async (tx) => {
      const rows = await lockRulesThatAreOn(tx, me.companyId);
      const rules = rows.map(ruleView);
      const outcome = decide(
        { ...asked, askedBy: me.id, askedAt: now.getTime() },
        rules.map(engineRule),
      );
      const saved = await tx
        .insert(question)
        .values({
          ...asked,
          companyId: me.companyId,
          askedBy: me.id,
          askedAt: now,
          dealId: await onlyOpenDeal(tx, asked.customerId),
          ruleId: outcome.ruleId,
          reason: reasonOf(outcome),
          waitsFor: await this.whoAnswers(tx, me.companyId, outcome),
        })
        .onConflictDoNothing()
        .returning({ id: question.id });
      if (outcome.kind === 'answered' && saved.length > 0) {
        await tx.insert(answer).values({
          questionId: asked.id,
          isYes: true,
          words: rules.find(({ id }) => id === outcome.ruleId)?.answer ?? null,
          ruleId: outcome.ruleId,
          givenAt: now,
        });
      }
    });
  }

  private async whoAnswers(tx: Database, companyId: string, outcome: Outcome): Promise<string[]> {
    switch (outcome.kind) {
      case 'answered':
        return [];
      case 'asksPerson': {
        const people = await this.team(tx, companyId, inArray(member.id, [...outcome.memberIds]));
        return people.length > 0 ? people : this.team(tx, companyId, eq(member.role, 'owner'));
      }
      case 'asksOwner':
        return this.team(tx, companyId, eq(member.role, 'owner'));
    }
  }

  private async team(tx: Database, companyId: string, filter: SQL): Promise<string[]> {
    const people = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.companyId, companyId), isNull(member.leftAt), filter));
    return people.map(({ id }) => id);
  }
}

function reasonOf(outcome: Outcome): LiveQuestion['reason'] {
  switch (outcome.kind) {
    case 'answered':
      return null;
    case 'asksPerson':
      return 'personDecides';
    case 'asksOwner':
      return outcome.reason;
  }
}
