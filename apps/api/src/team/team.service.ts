import type { CompanyDetails, MemberDetails } from '@ask-once/contract';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq, isNull, max } from 'drizzle-orm';
import { endSessions, newJoinCode, type SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { checkRoom } from '../db/checks.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { answer, company, member, question, task } from '../db/schema.js';
import { waitsFor } from '../questions/questions.queries.js';

const mostMembers = 200;

@Injectable()
export class TeamService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async changeCompany({ companyId }: SignedIn, details: CompanyDetails): Promise<void> {
    await this.checkOwn(companyId);
    await this.db.update(company).set(details).where(eq(company.id, companyId));
  }

  async add({ companyId }: SignedIn, details: MemberDetails): Promise<void> {
    await this.checkOwn(companyId);
    await checkRoom(this.db, member, companyId, mostMembers);
    const [last] = await this.db
      .select({ position: max(member.position) })
      .from(member)
      .where(eq(member.companyId, companyId));
    await this.db.insert(member).values({
      ...details,
      companyId,
      role: 'worker',
      position: (last?.position ?? 0) + 1,
      joinCode: newJoinCode(),
    });
  }

  async remove(me: SignedIn, id: string): Promise<void> {
    await this.checkOwn(me.companyId);
    if (id === me.id) {
      throw new BadRequestException('You cannot remove yourself.');
    }
    await this.db.transaction(async (tx) => {
      const gone = await tx
        .update(member)
        .set({ leftAt: this.clock(), joinCode: newJoinCode() })
        .where(and(eq(member.id, id), eq(member.companyId, me.companyId), isNull(member.leftAt)))
        .returning({ id: member.id });
      if (gone.length === 0) {
        throw new NotFoundException('We do not know this person.');
      }
      await endSessions(tx, id);
      await tx
        .update(task)
        .set({ assignedTo: me.id })
        .where(and(eq(task.assignedTo, id), isNull(task.doneAt)));
      await this.passQuestionsOn(tx, me, id);
    });
  }

  private async passQuestionsOn(tx: Database, me: SignedIn, id: string): Promise<void> {
    const waiting = await tx
      .select({ id: question.id, people: question.waitsFor })
      .from(question)
      .leftJoin(answer, eq(answer.questionId, question.id))
      .where(and(eq(question.companyId, me.companyId), waitsFor(id)));
    for (const { id: questionId, people } of waiting) {
      const others = people.filter((person) => person !== id);
      await tx
        .update(question)
        .set({ waitsFor: others.length > 0 ? others : [me.id] })
        .where(eq(question.id, questionId));
    }
  }

  private async checkOwn(companyId: string): Promise<void> {
    const [found] = await this.db
      .select({ isExample: company.isExample })
      .from(company)
      .where(eq(company.id, companyId));
    if (!found || found.isExample) {
      throw new ForbiddenException('You can do this in your own company.');
    }
  }
}
