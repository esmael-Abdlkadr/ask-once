import { joinSchema, type Invite, type Join, type Session } from '@ask-once/contract';
import { Body, Controller, Get, Inject, NotFoundException, Post } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { member } from '../db/schema.js';
import { Validated } from '../validated.js';
import { ForEveryone, Me, OwnerOnly } from './access.guard.js';
import { startSession, type SignedIn } from './sessions.queries.js';

@Controller('api')
export class SessionsController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @ForEveryone()
  @Post('sessions')
  async join(@Body(new Validated(joinSchema)) { code }: Join): Promise<Session> {
    const [found] = await this.db.select().from(member).where(eq(member.joinCode, code));
    if (!found) {
      throw new NotFoundException('We do not know this code. Please check it.');
    }
    const { id, name, title, role } = found;
    return {
      token: await startSession(this.db, id, this.clock()),
      member: { id, name, title, role },
    };
  }

  @OwnerOnly()
  @Get('invites')
  invites(@Me() { companyId }: SignedIn): Promise<Invite[]> {
    return this.db
      .select({ memberId: member.id, code: member.joinCode })
      .from(member)
      .where(eq(member.companyId, companyId))
      .orderBy(asc(member.position));
  }
}
