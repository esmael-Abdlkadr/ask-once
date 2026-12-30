import type {
  Deciders,
  ReadRule,
  Rule,
  RuleAbout,
  RuleDraft,
  TurnOnRule,
} from '@ask-once/contract';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, isNull, max } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { endOfMonthAfter } from '../companies/calendar.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, customer, member, rule, topic } from '../db/schema.js';
import { amountsIn } from '../reading/amounts.js';
import { keywordsOf } from '../reading/plain-question.js';
import { Reader } from '../reading/reader.js';
import { lastWeekOf } from '../weeks/weeks.queries.js';
import { ruleView } from './rules.queries.js';

type TopicRow = typeof topic.$inferSelect;

const suggestedMonths = 6;

@Injectable()
export class RulesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Reader) private readonly reader: Reader,
  ) {}

  async read({ companyId }: SignedIn, { about, spoken }: ReadRule): Promise<RuleDraft> {
    const [workers, timeZone, known] = await Promise.all([
      this.db
        .select({ id: member.id, name: member.name })
        .from(member)
        .where(
          and(eq(member.companyId, companyId), eq(member.role, 'worker'), isNull(member.leftAt)),
        )
        .orderBy(asc(member.position)),
      this.timeZoneOf(companyId),
      about.kind === 'topic' ? this.topicOf(this.db, companyId, about.topicId) : null,
    ]);
    const question = about.kind === 'topic' ? (known?.question ?? '') : about.question;
    const { deciderNames, ...words } = await this.reader.rule(
      question,
      spoken,
      known?.measure ?? null,
      workers.map(({ name }) => name),
    );
    const memberIds = workers.filter(({ name }) => deciderNames.includes(name)).map(({ id }) => id);
    const deciders: Deciders =
      memberIds.length === 0 ? { kind: 'team' } : { kind: 'people', memberIds };
    const validUntil = endOfMonthAfter(this.clock(), suggestedMonths, timeZone).toISOString();
    return { ...words, deciders, validUntil };
  }

  async turnOn(me: SignedIn, request: TurnOnRule): Promise<Rule> {
    const now = this.clock();
    checkRule(request, now);
    const { about, customerId, limit, answer, deciders, spoken } = request;

    return this.db.transaction(async (tx) => {
      await this.checkPeople(tx, me.companyId, deciders);
      await this.checkCustomer(tx, me.companyId, customerId);
      const { id: topicId } = await this.topicFor(tx, me.companyId, about, limit);
      await tx.select({ id: topic.id }).from(topic).where(eq(topic.id, topicId)).for('update');
      const sameRule = and(
        eq(rule.topicId, topicId),
        customerId ? eq(rule.customerId, customerId) : isNull(rule.customerId),
      );
      await tx
        .update(rule)
        .set({ endedAt: now })
        .where(and(sameRule, isNull(rule.endedAt)));
      const [last] = await tx
        .select({ version: max(rule.version) })
        .from(rule)
        .where(sameRule);
      const lastWeek = await lastWeekOf(tx, me.companyId, now);
      const [saved] = await tx
        .insert(rule)
        .values({
          companyId: me.companyId,
          topicId,
          customerId,
          version: (last?.version ?? 0) + 1,
          limit,
          answer,
          deciders,
          spoken,
          learnedFrom: lastWeek.filter((asked) => asked.topicId === topicId).length,
          setBy: me.id,
          validUntil: new Date(request.validUntil),
          createdAt: now,
        })
        .returning();
      if (!saved) {
        throw new Error('The rule was not saved.');
      }
      return ruleView(saved);
    });
  }

  async turnOff({ companyId }: SignedIn, ruleId: string): Promise<void> {
    const ended = await this.db
      .update(rule)
      .set({ endedAt: this.clock() })
      .where(and(eq(rule.id, ruleId), eq(rule.companyId, companyId), isNull(rule.endedAt)))
      .returning({ id: rule.id });
    if (ended.length === 0) {
      throw new NotFoundException('This rule is already off.');
    }
  }

  private async topicFor(
    tx: Database,
    companyId: string,
    about: RuleAbout,
    limit: TurnOnRule['limit'],
  ): Promise<Pick<TopicRow, 'id'>> {
    if (about.kind === 'topic') {
      return this.topicOf(tx, companyId, about.topicId);
    }
    const [last] = await tx
      .select({ position: max(topic.position) })
      .from(topic)
      .where(eq(topic.companyId, companyId));
    const keywords = keywordsOf(about.question);
    if (keywords.length === 0) {
      throw new BadRequestException('Please write the question with a few more words.');
    }
    const [saved] = await tx
      .insert(topic)
      .values({
        companyId,
        question: about.question,
        measure: limit && { unit: limit.unit, bound: limit.bound },
        keywords,
        position: (last?.position ?? 0) + 1,
      })
      .returning({ id: topic.id });
    if (!saved) {
      throw new Error('The question was not saved.');
    }
    return saved;
  }

  private async topicOf(db: Database, companyId: string, topicId: string): Promise<TopicRow> {
    const [found] = await db
      .select()
      .from(topic)
      .where(and(eq(topic.id, topicId), eq(topic.companyId, companyId)));
    if (!found) {
      throw new NotFoundException('We do not know this question.');
    }
    return found;
  }

  private async timeZoneOf(companyId: string): Promise<string> {
    const [found] = await this.db
      .select({ timeZone: company.timeZone })
      .from(company)
      .where(eq(company.id, companyId));
    return found?.timeZone ?? 'UTC';
  }

  private async checkPeople(tx: Database, companyId: string, deciders: Deciders): Promise<void> {
    if (deciders.kind === 'team') {
      return;
    }
    const team = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.companyId, companyId), isNull(member.leftAt)));
    if (!deciders.memberIds.every((id) => team.some((person) => person.id === id))) {
      throw new BadRequestException('This person is not in the team.');
    }
  }

  private async checkCustomer(
    tx: Database,
    companyId: string,
    customerId: string | null,
  ): Promise<void> {
    if (customerId === null) {
      return;
    }
    const found = await tx
      .select({ id: customer.id })
      .from(customer)
      .where(and(eq(customer.id, customerId), eq(customer.companyId, companyId)));
    if (found.length === 0) {
      throw new BadRequestException('We do not know this customer.');
    }
  }
}

function checkRule({ limit, answer, spoken, validUntil }: TurnOnRule, now: Date): void {
  if (Date.parse(validUntil) <= now.getTime()) {
    throw new BadRequestException('The last day of the rule must be in the future.');
  }
  if (limit && answer) {
    throw new BadRequestException('A rule has a limit or an answer, not both.');
  }
  if (limit && !wasSaid(limit, spoken)) {
    throw new BadRequestException('This number was not in what you said.');
  }
}

function wasSaid({ unit, value }: NonNullable<TurnOnRule['limit']>, spoken: string): boolean {
  return amountsIn(spoken).some((amount) => amount.unit === unit && amount.value === value);
}
