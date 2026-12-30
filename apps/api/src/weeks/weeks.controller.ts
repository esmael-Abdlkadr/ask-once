import type { Week } from '@ask-once/contract';
import { Controller, Get, Inject, NotFoundException } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { weeksBefore } from '../companies/calendar.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, pastQuestion } from '../db/schema.js';
import { ownWeeks, type AnsweredQuestion } from './weeks.queries.js';

const workdays = 5;
const wholeWeek = 7;

@OwnerOnly()
@Controller('api/weeks')
export class WeeksController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @Get()
  async weeks(@Me() { companyId }: SignedIn): Promise<Week[]> {
    const [found] = await this.db.select().from(company).where(eq(company.id, companyId));
    if (!found) {
      throw new NotFoundException();
    }
    return found.isExample ? this.exampleWeeks(found) : this.ownWeeks(found);
  }

  private async ownWeeks(own: typeof company.$inferSelect): Promise<Week[]> {
    const weeks = await ownWeeks(this.db, own, this.clock());
    return weeks.map(({ startsAt, questions }) => weekView(startsAt, wholeWeek, questions));
  }

  private async exampleWeeks({
    id,
    lastWeekStartsAt,
    timeZone,
  }: typeof company.$inferSelect): Promise<Week[]> {
    const rows = await this.db
      .select()
      .from(pastQuestion)
      .where(eq(pastQuestion.companyId, id))
      .orderBy(asc(pastQuestion.weeksAgo), asc(pastQuestion.askedAt));
    return [...Map.groupBy(rows, ({ weeksAgo }) => weeksAgo)].map(([weeksAgo, questions]) =>
      weekView(weeksBefore(lastWeekStartsAt, weeksAgo - 1, timeZone), workdays, questions),
    );
  }
}

function weekView(startsAt: Date, days: number, questions: readonly AnsweredQuestion[]): Week {
  return {
    startsAt: startsAt.toISOString(),
    days,
    questions: questions.map((asked) => ({
      id: asked.id,
      customerId: asked.customerId,
      topicId: asked.topicId,
      askedBy: asked.askedBy,
      amount: asked.amount,
      askedAt: asked.askedAt.toISOString(),
      answeredAt: asked.answeredAt.toISOString(),
      words: asked.words,
      answer: asked.answer,
    })),
  };
}
