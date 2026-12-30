import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { member, session } from '../db/schema.js';

export type SignedIn = Pick<
  typeof member.$inferSelect,
  'id' | 'companyId' | 'name' | 'title' | 'role'
>;

const codeLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newJoinCode(): string {
  return Array.from(randomBytes(8), (byte) => codeLetters[byte % codeLetters.length]).join('');
}

export async function memberOfToken(db: Database, token: string): Promise<SignedIn | undefined> {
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
    .where(eq(session.tokenHash, hashOf(token)));
  return found;
}

export async function startSession(db: Database, memberId: string, now: Date): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.insert(session).values({ tokenHash: hashOf(token), memberId, createdAt: now });
  return token;
}

function hashOf(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
