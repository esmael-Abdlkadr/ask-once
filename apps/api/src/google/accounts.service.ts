import type { GoogleResult } from '@ask-once/contract';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { startSession } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { startOwnCompany } from '../companies/own-company.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { account, member } from '../db/schema.js';
import type { GooglePerson } from './id-token.js';

@Injectable()
export class AccountsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  signIn({ googleId, email, name }: GooglePerson, timeZone: string): Promise<GoogleResult> {
    const now = this.clock();
    return this.db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(account)
        .values({ googleId, email, createdAt: now })
        .onConflictDoUpdate({ target: account.googleId, set: { email } })
        .returning({ id: account.id });
      if (!saved) {
        throw new Error('The account was not saved.');
      }
      const [known] = await tx.select().from(member).where(eq(member.accountId, saved.id));
      const owner = known ?? (await startOwnCompany(tx, saved.id, name, timeZone, now));
      return {
        kind: 'signedIn',
        isNew: known === undefined,
        session: {
          token: await startSession(tx, owner.id, now),
          member: { id: owner.id, name: owner.name, title: owner.title, role: owner.role },
        },
      };
    });
  }

  async accountOf(memberId: string): Promise<{ email: string; companyId: string }> {
    const [found] = await this.db
      .select({ email: account.email, companyId: member.companyId })
      .from(member)
      .innerJoin(account, eq(account.id, member.accountId))
      .where(and(eq(member.id, memberId), eq(member.role, 'owner'), isNull(member.leftAt)));
    if (!found) {
      throw new ForbiddenException('Please sign in with Google first.');
    }
    return found;
  }
}
