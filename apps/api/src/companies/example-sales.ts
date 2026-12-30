import type { ExampleCompany } from '@ask-once/examples';
import type { Database } from '../db/database.js';
import { customer, deal, note, task } from '../db/schema.js';
import { idOf, type Ids } from './example-ids.js';

type CopyPlace = {
  companyId: string;
  memberIds: Ids;
  customerIds: Ids;
  day: (days: number, clock: string) => Date;
};

const morning = '08:30';

export function exampleContact(key: string, position: number) {
  return { phone: `+1 212 555 01${10 + position}`, email: `${key}@example.com` };
}

export async function copySales(
  tx: Database,
  { customers, sales }: ExampleCompany,
  { companyId, memberIds, customerIds, day }: CopyPlace,
): Promise<void> {
  await tx.insert(customer).values(
    sales.leads.map(({ key, name, about, daysAgo }, index) => {
      const position = customers.length + index;
      return {
        id: idOf(customerIds, key),
        companyId,
        name,
        about,
        kind: 'lead' as const,
        since: day(-daysAgo, morning),
        position,
        agreed: [],
        open: [],
        ...exampleContact(key, position),
      };
    }),
  );
  await tx.insert(deal).values(
    sales.deals.map(({ startedDaysAgo, movedDaysAgo, ...known }) => ({
      companyId,
      customerId: idOf(customerIds, known.customer),
      title: known.title,
      amount: known.amount,
      stage: known.stage,
      assignedTo: idOf(memberIds, known.assignedTo),
      lostBecause: known.lostBecause ?? null,
      createdAt: day(-startedDaysAgo, morning),
      movedAt: day(-movedDaysAgo, morning),
    })),
  );
  await tx.insert(task).values(
    sales.tasks.map(({ words, inDays, at, isDone, ...known }) => ({
      companyId,
      customerId: known.customer === null ? null : idOf(customerIds, known.customer),
      words,
      dueAt: day(inDays, at),
      assignedTo: idOf(memberIds, known.assignedTo),
      createdAt: day(Math.min(inDays, 0) - 2, morning),
      doneAt: isDone ? day(inDays, at) : null,
    })),
  );
  await tx.insert(note).values(
    sales.notes.map(({ words, daysAgo, at, ...known }) => ({
      companyId,
      customerId: idOf(customerIds, known.customer),
      writtenBy: idOf(memberIds, known.writtenBy),
      words,
      writtenAt: day(-daysAgo, at),
    })),
  );
}
