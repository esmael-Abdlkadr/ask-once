import { BadRequestException } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import type { Database } from './database.js';
import { customer, member, type deal, type note, type task } from './schema.js';

type CountedTable = typeof customer | typeof member | typeof deal | typeof note | typeof task;

export async function checkRoom(
  db: Database,
  table: CountedTable,
  companyId: string,
  most: number,
  adding = 1,
): Promise<void> {
  const [found] = await db
    .select({ rows: count() })
    .from(table)
    .where(eq(table.companyId, companyId));
  if ((found?.rows ?? 0) + adding > most) {
    throw new BadRequestException(`The list is full. It can have ${most} of these.`);
  }
}

export async function checkMember(db: Database, companyId: string, id: string): Promise<void> {
  const found = await db
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.id, id), eq(member.companyId, companyId)));
  if (found.length === 0) {
    throw new BadRequestException('We do not know this person.');
  }
}

export async function checkCustomer(db: Database, companyId: string, id: string): Promise<void> {
  const found = await db
    .select({ id: customer.id })
    .from(customer)
    .where(and(eq(customer.id, id), eq(customer.companyId, companyId)));
  if (found.length === 0) {
    throw new BadRequestException('We do not know this customer.');
  }
}
