import { and, asc, eq, gte, isNotNull, isNull, lt } from 'drizzle-orm';
import { startOf, weekBefore } from '../companies/calendar.js';
import type { Database } from '../db/database.js';
import { answer, company, pastQuestion, question } from '../db/schema.js';

export type AnsweredQuestion = Omit<typeof pastQuestion.$inferSelect, 'companyId'>;
type Span = { from: Date; to: Date };

const weeksShown = [1, 2];

export async function ownWeeks(
  db: Database,
  { id, timeZone }: Pick<typeof company.$inferSelect, 'id' | 'timeZone'>,
  now: Date,
): Promise<{ startsAt: Date; questions: AnsweredQuestion[] }[]> {
  return Promise.all(
    weeksShown.map(async (weeksAgo) => {
      const span = spanOf(now, weeksAgo, timeZone);
      return { startsAt: span.from, questions: await answeredIn(db, id, span, weeksAgo) };
    }),
  );
}

export async function lastWeekOf(
  db: Database,
  companyId: string,
  now: Date,
): Promise<AnsweredQuestion[]> {
  const [found] = await db.select().from(company).where(eq(company.id, companyId));
  if (!found) {
    return [];
  }
  return found.isExample
    ? db
        .select()
        .from(pastQuestion)
        .where(and(eq(pastQuestion.companyId, companyId), eq(pastQuestion.weeksAgo, 1)))
    : answeredIn(db, companyId, spanOf(now, 1, found.timeZone), 1);
}

function spanOf(now: Date, weeksAgo: number, timeZone: string): Span {
  const monday = weekBefore(now, weeksAgo, timeZone);
  return { from: startOf(monday, timeZone), to: startOf(monday.add({ weeks: 1 }), timeZone) };
}

async function answeredIn(
  db: Database,
  companyId: string,
  { from, to }: Span,
  weeksAgo: number,
): Promise<AnsweredQuestion[]> {
  const rows = await db
    .select({ question, answer })
    .from(question)
    .innerJoin(answer, eq(answer.questionId, question.id))
    .where(
      and(
        eq(question.companyId, companyId),
        isNotNull(question.customerId),
        isNull(answer.ruleId),
        gte(question.askedAt, from),
        lt(question.askedAt, to),
      ),
    )
    .orderBy(asc(question.askedAt));
  return rows.flatMap(({ question: { customerId, ...asked }, answer: given }) =>
    customerId === null
      ? []
      : [
          {
            id: asked.id,
            customerId,
            topicId: asked.topicId,
            askedBy: asked.askedBy,
            weeksAgo,
            amount: asked.amount,
            askedAt: asked.askedAt,
            answeredAt: given.givenAt,
            words: asked.words,
            answer: given.words ?? (given.isYes ? 'Yes.' : 'No.'),
          },
        ],
  );
}
