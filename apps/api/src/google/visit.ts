import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { Vault } from './vault.js';

export const visitMinutes = 10;
const purpose = 'google visit';

const visitSchema = z.object({
  state: z.string(),
  verifier: z.string(),
  endsAt: z.number(),
  goal: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('signIn'), timeZone: z.string() }),
    z.object({ kind: z.literal('mailbox'), memberId: z.uuid() }),
  ]),
});

export type Visit = z.infer<typeof visitSchema>;

export function newVisit(goal: Visit['goal'], now: Date): Visit {
  return {
    goal,
    state: randomBytes(24).toString('base64url'),
    verifier: randomBytes(32).toString('base64url'),
    endsAt: now.getTime() + visitMinutes * 60_000,
  };
}

export function challengeOf({ verifier }: Visit): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function lockVisit(vault: Vault, visit: Visit): string {
  return vault.lock(JSON.stringify(visit), purpose);
}

export function readVisit(vault: Vault, locked: string, state: string, now: Date): Visit | null {
  const text = vault.unlock(locked, purpose);
  const visit = text === null ? null : visitSchema.parse(JSON.parse(text));
  return visit && visit.endsAt > now.getTime() && isSame(visit.state, state) ? visit : null;
}

function isSame(one: string, other: string): boolean {
  const [a, b] = [Buffer.from(one), Buffer.from(other)];
  return a.length === b.length && timingSafeEqual(a, b);
}
