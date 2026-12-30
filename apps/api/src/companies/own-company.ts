import type { Measure } from '@ask-once/contract';
import { newJoinCode } from '../access/sessions.queries.js';
import type { Database } from '../db/database.js';
import { company, member, topic } from '../db/schema.js';
import { startOf, weekBefore } from './calendar.js';

type FirstTopic = { question: string; measure: Measure | null; keywords: string[] };

const firstTopics: readonly FirstTopic[] = [
  {
    question: 'Can I give a discount?',
    measure: { unit: 'percent', bound: 'atMost' },
    keywords: ['discount', 'off', 'less', 'cheaper', 'percent'],
  },
  {
    question: 'Can we move the visit?',
    measure: { unit: 'hours', bound: 'atLeast' },
    keywords: ['move', 'another day', 'change the day', 'later', 'postpone'],
  },
  {
    question: 'What does extra work cost?',
    measure: null,
    keywords: ['cost', 'price', 'how much', 'extra'],
  },
];

export async function startOwnCompany(
  tx: Database,
  accountId: string,
  ownerName: string,
  timeZone: string,
  now: Date,
): Promise<typeof member.$inferSelect> {
  const [saved] = await tx
    .insert(company)
    .values({
      isExample: false,
      name: `${ownerName}’s company`,
      trade: '',
      timeZone,
      lastWeekStartsAt: startOf(weekBefore(now, 1, timeZone), timeZone),
      createdAt: now,
    })
    .returning({ id: company.id });
  if (!saved) {
    throw new Error('The company was not saved.');
  }
  await tx
    .insert(topic)
    .values(firstTopics.map((first, position) => ({ ...first, companyId: saved.id, position })));
  const [owner] = await tx
    .insert(member)
    .values({
      companyId: saved.id,
      accountId,
      name: ownerName,
      title: 'Owner',
      role: 'owner',
      position: 0,
      joinCode: newJoinCode(),
    })
    .returning();
  if (!owner) {
    throw new Error('The owner was not saved.');
  }
  return owner;
}
