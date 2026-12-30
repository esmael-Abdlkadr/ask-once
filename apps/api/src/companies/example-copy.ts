import { randomUUID } from 'node:crypto';
import type { ExampleCompany } from '@ask-once/examples';
import { newJoinCode } from '../access/sessions.queries.js';
import type { Database } from '../db/database.js';
import { company, customer, member, pastQuestion, topic } from '../db/schema.js';
import { dayFrom, lastFullWeek, momentIn, monthsBefore, startOf } from './calendar.js';
import { copySales, exampleContact } from './example-sales.js';
import { idOf, idsFor } from './example-ids.js';

export async function copyExample(
  db: Database,
  example: ExampleCompany,
  timeZone: string,
  now: Date,
): Promise<{ ownerId: string }> {
  const companyId = randomUUID();
  const lastWeek = lastFullWeek(now, timeZone);
  const people = [{ key: 'owner', ...example.owner }, ...example.workers];
  const memberIds = idsFor(people);
  const customerIds = idsFor([...example.customers, ...example.sales.leads]);
  const topicIds = idsFor(example.topics);

  await db.transaction(async (tx) => {
    await tx.insert(company).values({
      id: companyId,
      name: example.name,
      trade: example.trade,
      timeZone,
      lastWeekStartsAt: startOf(lastWeek, timeZone),
      createdAt: now,
    });
    await tx.insert(member).values(
      people.map(({ key, name, title }, position) => ({
        id: idOf(memberIds, key),
        companyId,
        name,
        title,
        role: key === 'owner' ? ('owner' as const) : ('worker' as const),
        position,
        joinCode: newJoinCode(),
      })),
    );
    await tx.insert(customer).values(
      example.customers.map(({ key, name, about, monthsWithUs, agreed, open }, position) => ({
        id: idOf(customerIds, key),
        companyId,
        name,
        about,
        since: monthsBefore(lastWeek, monthsWithUs, timeZone),
        position,
        ...exampleContact(key, position),
        agreed: [...agreed],
        open: open.map(({ since, ...point }) => ({
          ...point,
          since: momentIn(lastWeek, since, timeZone).toISOString(),
        })),
      })),
    );
    await copySales(tx, example, {
      companyId,
      memberIds,
      customerIds,
      day: (days, clock) => dayFrom(now, days, clock, timeZone),
    });
    await tx.insert(topic).values(
      example.topics.map(({ key, question, measure, keywords, sayThis }, position) => ({
        id: idOf(topicIds, key),
        companyId,
        question,
        measure,
        keywords: [...keywords],
        sayThis,
        position,
      })),
    );
    await tx.insert(pastQuestion).values(
      example.weeks.flatMap((questions, index) => {
        const monday = lastWeek.subtract({ weeks: index });
        return questions.map(({ amount, words, answer, ...past }) => ({
          companyId,
          customerId: idOf(customerIds, past.customer),
          topicId: past.topic === null ? null : idOf(topicIds, past.topic),
          askedBy: idOf(memberIds, past.askedBy),
          weeksAgo: index + 1,
          amount,
          askedAt: momentIn(monday, past.askedAt, timeZone),
          answeredAt: momentIn(monday, past.answeredAt, timeZone),
          words,
          answer,
        }));
      }),
    );
  });
  return { ownerId: idOf(memberIds, 'owner') };
}
