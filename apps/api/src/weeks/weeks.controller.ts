import type { Week } from '@ask-once/contract';
import { Controller, Get, Inject } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { weeksBefore } from '../companies/calendar.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, pastQuestion } from '../db/schema.js';

const workdays = 5;

@Controller('api/weeks')
export class WeeksController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @OwnerOnly()
  @Get()
  async weeks(@Me() { companyId }: SignedIn): Promise<Week[]> {
    const rows = await this.db
      .select()
      .from(pastQuestion)
      .innerJoin(company, eq(company.id, pastQuestion.companyId))
      .where(eq(pastQuestion.companyId, companyId))
      .orderBy(asc(pastQuestion.weeksAgo), asc(pastQuestion.askedAt));

    const weeks = Map.groupBy(rows, (row) => row.past_question.weeksAgo);
    return [...weeks].map(([weeksAgo, inWeek]) => ({
      startsAt: weekStart(inWeek[0]?.company, weeksAgo),
      days: workdays,
      questions: inWeek.map(({ past_question: question }) => ({
        id: question.id,
        customerId: question.customerId,
        topicId: question.topicId,
        askedBy: question.askedBy,
        amount: question.amount,
        askedAt: question.askedAt.toISOString(),
        answeredAt: question.answeredAt.toISOString(),
        words: question.words,
        answer: question.answer,
      })),
    }));
  }
}

function weekStart(owner: typeof company.$inferSelect | undefined, weeksAgo: number): string {
  if (!owner) {
    throw new Error('A week without questions cannot be shown.');
  }
  return weeksBefore(owner.lastWeekStartsAt, weeksAgo - 1, owner.timeZone).toISOString();
}
