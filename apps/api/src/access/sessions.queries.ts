import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { member, session } from '../db/schema.js';

export type SignedIn = Pick<
  typeof member.$inferSelect,
  'id' | 'companyId' | 'name' | 'title' | 'role'
>;

const sessionMs = 30 * 24 * 60 * 60 * 1000;
const codeLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newJoinCode(): string {
  return Array.from(randomBytes(8), (byte) => codeLetters[byte % codeLetters.length]).join('');
}

export async function memberOfToken(
  db: Database,
  token: string,
  now: Date,
): Promise<SignedIn | undefined> {
  const [found] = await db
    .select({
      id: member.id,
      companyId: member.companyId,
      name: member.name,
      title: member.title,
      role: member.role,
    })
    .from(session)
    .innerJoin(member, eq(member.id, session.memberId))
    .where(
      and(
        eq(session.tokenHash, hashOf(token)),
        gt(session.createdAt, new Date(now.getTime() - sessionMs)),
        isNull(member.leftAt),
      ),
    );
  return found;
}

export async function startSession(db: Database, memberId: string, now: Date): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.insert(session).values({ tokenHash: hashOf(token), memberId, createdAt: now });
  return token;
}

export async function endSessions(db: Database, memberId: string): Promise<void> {
  await db.delete(session).where(eq(session.memberId, memberId));
}

function hashOf(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
