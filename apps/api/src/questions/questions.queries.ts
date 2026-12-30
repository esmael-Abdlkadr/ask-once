import type { LiveQuestion } from '@ask-once/contract';
import { priceAfter } from '@ask-once/engine';
import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from '../db/database.js';
import { answer, deal, member, message, question, rule, topic } from '../db/schema.js';
import { discountIn } from '../deals/discount.js';

const answerer = alias(member, 'answerer');
const ruleOwner = alias(member, 'rule_owner');
const pageSize = 50;

export async function liveQuestions(
  db: Database,
  companyId: string,
  filter?: SQL,
): Promise<LiveQuestion[]> {
  const rows = await db
    .select({ question, answer, message, rule, topic, deal, answerer, ruleOwner })
    .from(question)
    .leftJoin(answer, eq(answer.questionId, question.id))
    .leftJoin(message, eq(message.questionId, question.id))
    .leftJoin(rule, eq(rule.id, question.ruleId))
    .leftJoin(topic, eq(topic.id, question.topicId))
    .leftJoin(deal, eq(deal.id, question.dealId))
    .leftJoin(answerer, eq(answerer.id, answer.givenBy))
    .leftJoin(ruleOwner, eq(ruleOwner.id, rule.setBy))
    .where(and(eq(question.companyId, companyId), filter))
    .orderBy(desc(question.askedAt))
    .limit(pageSize);
  return rows.map(liveQuestion);
}

export function waitsFor(memberId: string): SQL {
  return sql`${answer.questionId} is null and ${question.waitsFor} @> ${JSON.stringify([memberId])}::jsonb`;
}

export function askedBy(memberId: string): SQL {
  return eq(question.askedBy, memberId);
}

export function withId(id: string): SQL {
  return eq(question.id, id);
}

export function aboutCustomer(customerId: string): SQL {
  return eq(question.customerId, customerId);
}

type Row = {
  question: typeof question.$inferSelect;
  answer: typeof answer.$inferSelect | null;
  message: typeof message.$inferSelect | null;
  rule: typeof rule.$inferSelect | null;
  topic: typeof topic.$inferSelect | null;
  deal: typeof deal.$inferSelect | null;
  answerer: typeof member.$inferSelect | null;
  ruleOwner: typeof member.$inferSelect | null;
};

function liveQuestion(row: Row): LiveQuestion {
  const { id, words, customerId, topicId, amount, reason, askedAt } = row.question;
  return {
    id,
    words,
    customerId,
    topicId,
    amount,
    reason,
    askedBy: row.question.askedBy,
    askedAt: askedAt.toISOString(),
    waitsFor: row.answer ? [] : row.question.waitsFor,
    limit: row.rule?.limit ?? null,
    deal: row.deal && aboutDeal(row, row.deal),
    answer: row.answer && givenAnswer(row, row.answer),
    message: row.message && {
      words: row.message.words,
      by: row.message.writtenBy,
      at: row.message.writtenAt.toISOString(),
    },
  };
}

function aboutDeal(
  { topic: about, question: { amount: asked } }: Row,
  { id, title, amount }: NonNullable<Row['deal']>,
): LiveQuestion['deal'] {
  const discount = discountIn(about, asked);
  return { id, title, amount, price: discount && priceAfter(amount, discount) };
}

function givenAnswer(
  { rule: usedRule, answerer: person, ruleOwner: owner }: Row,
  { isYes, words, givenAt, ruleId }: NonNullable<Row['answer']>,
): NonNullable<LiveQuestion['answer']> {
  return {
    isYes,
    words,
    by: person?.name ?? owner?.name ?? '',
    at: givenAt.toISOString(),
    proof:
      ruleId && usedRule
        ? {
            ruleId,
            version: usedRule.version,
            limit: usedRule.limit,
            setBy: owner?.name ?? '',
            setAt: usedRule.createdAt.toISOString(),
            learnedFrom: usedRule.learnedFrom,
          }
        : null,
  };
}
