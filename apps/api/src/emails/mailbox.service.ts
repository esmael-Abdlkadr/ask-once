import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { mailbox } from '../db/schema.js';
import { GoogleProblem } from '../google/google.js';
import { GOOGLE_SETUP, type GoogleSetup } from '../google/google-setup.js';

@Injectable()
export class MailboxService {
  constructor(
    @Inject(GOOGLE_SETUP) private readonly setup: GoogleSetup | null,
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async connect(companyId: string, address: string, refreshToken: string): Promise<void> {
    if (!this.setup) {
      throw new Error('Google is not set up.');
    }
    const saved = {
      address,
      lockedKey: this.setup.vault.lock(refreshToken, purposeOf(companyId)),
      connectedAt: this.clock(),
      brokenAt: null,
    };
    await this.db
      .insert(mailbox)
      .values({ companyId, ...saved })
      .onConflictDoUpdate({ target: mailbox.companyId, set: saved });
  }

  async disconnect(companyId: string): Promise<void> {
    const [removed] = await this.db
      .delete(mailbox)
      .where(eq(mailbox.companyId, companyId))
      .returning();
    const key = removed && this.setup?.vault.unlock(removed.lockedKey, purposeOf(companyId));
    if (key) {
      await this.setup?.google.forget(key);
    }
  }

  async addressOf(companyId: string): Promise<string | null> {
    const row = await this.row(companyId);
    return row && !row.brokenAt ? row.address : null;
  }

  async send(companyId: string, email: string): Promise<void> {
    const row = await this.row(companyId);
    const key = row && this.setup?.vault.unlock(row.lockedKey, purposeOf(companyId));
    if (!this.setup || !key) {
      await this.markBroken(companyId);
      throw new GoogleProblem('refused', 'The mailbox has no key.');
    }
    try {
      await this.setup.google.send(key, email);
    } catch (error) {
      if (error instanceof GoogleProblem && error.kind === 'refused') {
        await this.markBroken(companyId);
      }
      throw error;
    }
  }

  private async markBroken(companyId: string): Promise<void> {
    await this.db
      .update(mailbox)
      .set({ brokenAt: this.clock() })
      .where(eq(mailbox.companyId, companyId));
  }

  private async row(companyId: string) {
    const [row] = await this.db.select().from(mailbox).where(eq(mailbox.companyId, companyId));
    return row;
  }
}

function purposeOf(companyId: string): string {
  return `mailbox ${companyId}`;
}
