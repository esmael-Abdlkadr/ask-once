import type { Email } from '@ask-once/contract';
import { asc, eq, type SQL } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { email, member } from '../db/schema.js';

export type SavedEmail = Email & { questionId: string | null };

export const notSure =
  'We do not know if it was sent. Please look in the Sent folder of your Gmail.';

const longestSendingMs = 60_000;

export async function emailsWhere(db: Database, filter: SQL, now: Date): Promise<SavedEmail[]> {
  const rows = await db
    .select({ email, by: member.name })
    .from(email)
    .innerJoin(member, eq(member.id, email.writtenBy))
    .where(filter)
    .orderBy(asc(email.writtenAt));
  return rows.map(({ email: { id, questionId, to, subject, words, ...row }, by }) => {
    const isForgotten =
      row.state === 'sending' && now.getTime() - row.writtenAt.getTime() > longestSendingMs;
    return {
      id,
      questionId,
      to,
      subject,
      words,
      by,
      at: row.writtenAt.toISOString(),
      problem: isForgotten ? notSure : row.problem,
      state: isForgotten ? 'unclear' : row.state,
    };
  });
}
