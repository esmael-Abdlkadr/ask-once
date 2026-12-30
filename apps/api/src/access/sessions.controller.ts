import { joinSchema, type Invite, type Join, type Session } from '@ask-once/contract';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, member } from '../db/schema.js';
import { Validated } from '../validated.js';
import { ForEveryone, Me, OwnerOnly } from './access.guard.js';
import { endSessions, newJoinCode, startSession, type SignedIn } from './sessions.queries.js';

@Controller('api')
export class SessionsController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @ForEveryone()
  @Post('sessions')
  async join(@Body(new Validated(joinSchema)) { code }: Join): Promise<Session> {
    const found = await this.memberWith(code);
    if (!found) {
      throw new NotFoundException('We do not know this code. Please ask for a new one.');
    }
    const { id, name, title, role } = found;
    return {
      token: await startSession(this.db, id, this.clock()),
      member: { id, name, title, role },
    };
  }

  @Delete('session')
  @HttpCode(204)
  async leave(@Me() { id }: SignedIn): Promise<void> {
    await endSessions(this.db, id);
  }

  @OwnerOnly()
  @Get('invites')
  invites(@Me() { companyId }: SignedIn): Promise<Invite[]> {
    return this.db
      .select({ memberId: member.id, code: member.joinCode })
      .from(member)
      .where(and(eq(member.companyId, companyId), isNull(member.leftAt)))
      .orderBy(asc(member.position));
  }

  private async memberWith(code: string) {
    const hasCode = and(eq(member.joinCode, code), isNull(member.leftAt));
    const [found] = await this.db
      .select({ member, isExample: company.isExample })
      .from(member)
      .innerJoin(company, eq(company.id, member.companyId))
      .where(hasCode);
    if (!found || found.isExample) {
      return found?.member;
    }
    const [used] = await this.db
      .update(member)
      .set({ joinCode: newJoinCode() })
      .where(hasCode)
      .returning();
    return used;
  }
}
