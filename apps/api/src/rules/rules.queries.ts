import type { Rule } from '@ask-once/contract';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { rule } from '../db/schema.js';

export type RuleRow = typeof rule.$inferSelect;

export function rulesThatAreOn(db: Database, companyId: string): Promise<RuleRow[]> {
  return db
    .select()
    .from(rule)
    .where(and(eq(rule.companyId, companyId), isNull(rule.endedAt)))
    .orderBy(asc(rule.createdAt));
}

export function lockRulesThatAreOn(db: Database, companyId: string): Promise<RuleRow[]> {
  return db
    .select()
    .from(rule)
    .where(and(eq(rule.companyId, companyId), isNull(rule.endedAt)))
    .for('share');
}

export function ruleView(row: RuleRow): Rule {
  const { id, topicId, customerId, version, limit, answer, deciders, spoken, learnedFrom } = row;
  return {
    id,
    topicId,
    customerId,
    version,
    limit,
    answer,
    deciders,
    spoken,
    learnedFrom,
    validUntil: row.validUntil.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}
