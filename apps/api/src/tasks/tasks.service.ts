import type { Task, TaskDetails } from '@ask-once/contract';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, gt, isNull, or, type SQL } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { checkCustomer, checkMember, checkRoom } from '../db/checks.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { task } from '../db/schema.js';

const mostTasks = 500;
const doneShownMs = 14 * 24 * 60 * 60 * 1000;

@Injectable()
export class TasksService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async all(me: SignedIn): Promise<Task[]> {
    const doneAfter = new Date(this.clock().getTime() - doneShownMs);
    const rows = await this.db
      .select()
      .from(task)
      .where(and(visibleTo(me), or(isNull(task.doneAt), gt(task.doneAt, doneAfter))))
      .orderBy(asc(task.dueAt), asc(task.createdAt));
    return rows.map(taskView);
  }

  async add(me: SignedIn, details: TaskDetails): Promise<Task> {
    await this.check(me, details);
    await checkRoom(this.db, task, me.companyId, mostTasks);
    const [added] = await this.db
      .insert(task)
      .values({ ...columnsOf(details), companyId: me.companyId, createdAt: this.clock() })
      .returning();
    return known(added);
  }

  async change(me: SignedIn, id: string, details: TaskDetails): Promise<Task> {
    await this.check(me, details);
    const [changed] = await this.db
      .update(task)
      .set(columnsOf(details))
      .where(and(visibleTo(me), eq(task.id, id)))
      .returning();
    return known(changed);
  }

  async finish(me: SignedIn, id: string, isDone: boolean): Promise<Task> {
    const [changed] = await this.db
      .update(task)
      .set({ doneAt: isDone ? this.clock() : null })
      .where(and(visibleTo(me), eq(task.id, id)))
      .returning();
    return known(changed);
  }

  async remove(me: SignedIn, id: string): Promise<void> {
    await this.db.delete(task).where(and(visibleTo(me), eq(task.id, id)));
  }

  private async check({ companyId }: SignedIn, details: TaskDetails): Promise<void> {
    await checkMember(this.db, companyId, details.assignedTo);
    if (details.customerId !== null) {
      await checkCustomer(this.db, companyId, details.customerId);
    }
  }
}

function visibleTo({ companyId, id, role }: SignedIn): SQL | undefined {
  return and(eq(task.companyId, companyId), role === 'owner' ? undefined : eq(task.assignedTo, id));
}

function columnsOf({ dueAt, ...details }: TaskDetails) {
  return { ...details, dueAt: new Date(dueAt) };
}

function known(row: typeof task.$inferSelect | undefined): Task {
  if (!row) {
    throw new NotFoundException('We do not know this task.');
  }
  return taskView(row);
}

function taskView({
  id,
  words,
  assignedTo,
  customerId,
  dueAt,
  doneAt,
}: typeof task.$inferSelect): Task {
  return {
    id,
    words,
    assignedTo,
    customerId,
    dueAt: dueAt.toISOString(),
    doneAt: doneAt?.toISOString() ?? null,
  };
}
