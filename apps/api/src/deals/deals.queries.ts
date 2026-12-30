import type { Deal } from '@ask-once/contract';
import { priceAfter } from '@ask-once/engine';
import { and, desc, eq, inArray, isNotNull, type SQL } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { answer, deal, question, topic } from '../db/schema.js';
import { discountIn } from './discount.js';

type Asked = Awaited<ReturnType<typeof questionsAboutDeals>>[number];

const openStages = ['new', 'talking', 'offer'] as const;

export async function dealsFor(
  db: Database,
  companyId: string,
  memberId: string,
  filter?: SQL,
): Promise<Deal[]> {
  const [rows, asked] = await Promise.all([
    db
      .select()
      .from(deal)
      .where(and(eq(deal.companyId, companyId), filter))
      .orderBy(desc(deal.movedAt), desc(deal.createdAt)),
    questionsAboutDeals(db, companyId),
  ]);
  return rows.map((row) =>
    dealView(
      row,
      asked.filter(({ dealId }) => dealId === row.id),
      memberId,
    ),
  );
}

export async function onlyOpenDeal(db: Database, customerId: string | null) {
  if (customerId === null) {
    return null;
  }
  const [found, ...others] = await db
    .select({ id: deal.id })
    .from(deal)
    .where(and(eq(deal.customerId, customerId), inArray(deal.stage, openStages)))
    .limit(2);
  return found && others.length === 0 ? found.id : null;
}

function questionsAboutDeals(db: Database, companyId: string) {
  return db
    .select({
      dealId: question.dealId,
      words: question.words,
      amount: question.amount,
      waitsFor: question.waitsFor,
      isYes: answer.isYes,
      ruleId: answer.ruleId,
      topic: { measure: topic.measure, keywords: topic.keywords },
    })
    .from(question)
    .leftJoin(answer, eq(answer.questionId, question.id))
    .leftJoin(topic, eq(topic.id, question.topicId))
    .where(and(eq(question.companyId, companyId), isNotNull(question.dealId)))
    .orderBy(desc(question.askedAt));
}

function dealView(row: typeof deal.$inferSelect, asked: readonly Asked[], memberId: string): Deal {
  const { id, customerId, title, amount, stage, assignedTo, lostBecause } = row;
  const discount = agreedDiscount(asked);
  return {
    id,
    customerId,
    title,
    amount,
    stage,
    assignedTo,
    lostBecause,
    price: discount ? priceAfter(amount, discount) : amount,
    discount,
    waitingQuestion:
      asked.find(({ isYes, waitsFor }) => isYes === null && waitsFor.includes(memberId))?.words ??
      null,
    createdAt: row.createdAt.toISOString(),
    movedAt: row.movedAt.toISOString(),
  };
}

function agreedDiscount(asked: readonly Asked[]): Deal['discount'] {
  for (const { isYes, amount, ruleId, topic: about } of asked) {
    const discount = isYes ? discountIn(about, amount) : null;
    if (discount) {
      return { ...discount, isByRule: ruleId !== null };
    }
  }
  return null;
}
