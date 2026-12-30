import type { Company, OpenCompany, Session } from '@ask-once/contract';
import { exampleCompanies } from '@ask-once/examples';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, desc, eq, lt, notInArray, or } from 'drizzle-orm';
import { startSession, type SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, customer, member, topic } from '../db/schema.js';
import { ruleView, rulesThatAreOn } from '../rules/rules.queries.js';
import { isTimeZone } from './calendar.js';
import { copyExample } from './example-copy.js';

const daysKept = 30;
const companiesKept = 1000;

@Injectable()
export class CompaniesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async open({ example: key, timeZone }: OpenCompany): Promise<Session> {
    const example = exampleCompanies.find((candidate) => candidate.key === key);
    if (!example || !isTimeZone(timeZone)) {
      throw new BadRequestException('We cannot open this example.');
    }
    const now = this.clock();
    await this.removeOldCopies(now);
    const { ownerId } = await copyExample(this.db, example, timeZone, now);
    return {
      token: await startSession(this.db, ownerId, now),
      member: { id: ownerId, ...example.owner, role: 'owner' },
    };
  }

  async view({ companyId, ...me }: SignedIn): Promise<Company> {
    const [found] = await this.db.select().from(company).where(eq(company.id, companyId));
    if (!found) {
      throw new NotFoundException();
    }
    const [members, topics, customers, rules] = await Promise.all([
      this.db
        .select({ id: member.id, name: member.name, title: member.title, role: member.role })
        .from(member)
        .where(eq(member.companyId, companyId))
        .orderBy(asc(member.position)),
      this.db
        .select({
          id: topic.id,
          question: topic.question,
          measure: topic.measure,
          sayThis: topic.sayThis,
        })
        .from(topic)
        .where(eq(topic.companyId, companyId))
        .orderBy(asc(topic.position)),
      this.db
        .select({ id: customer.id, name: customer.name, archivedAt: customer.archivedAt })
        .from(customer)
        .where(eq(customer.companyId, companyId))
        .orderBy(asc(customer.position)),
      rulesThatAreOn(this.db, companyId),
    ]);
    const { name, trade, timeZone } = found;
    return {
      name,
      trade,
      timeZone,
      me,
      members,
      topics,
      customers: customers.map(({ archivedAt, ...known }) => ({
        ...known,
        isArchived: archivedAt !== null,
      })),
      rules: rules.map(ruleView),
    };
  }

  private async removeOldCopies(now: Date): Promise<void> {
    const newest = this.db
      .select({ id: company.id })
      .from(company)
      .orderBy(desc(company.createdAt))
      .limit(companiesKept);
    await this.db
      .delete(company)
      .where(or(lt(company.createdAt, daysBefore(now, daysKept)), notInArray(company.id, newest)));
  }
}

function daysBefore(moment: Date, days: number): Date {
  return new Date(moment.getTime() - days * 24 * 60 * 60 * 1000);
}
