import type {
  CustomerDetails,
  CustomerPage,
  CustomerSummary,
  ImportResult,
} from '@ask-once/contract';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, max } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { checkRoom } from '../db/checks.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, customer, deal, email, member, note, pastQuestion, topic } from '../db/schema.js';
import { dealsFor } from '../deals/deals.queries.js';
import { aboutCustomer, liveQuestions } from '../questions/questions.queries.js';
import { emailsWhere } from '../emails/emails.queries.js';
import { lastWeekOf } from '../weeks/weeks.queries.js';
import { customerPage, customerSummary } from './customer-view.js';
import { newCustomersOnly } from './known-customers.js';

const mostCustomers = 1_000;
const mostNotes = 2_000;

@Injectable()
export class CustomersService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async all({ companyId, id: ownerId }: SignedIn): Promise<CustomerSummary[]> {
    const [customers, lastWeek, live] = await Promise.all([
      this.db
        .select()
        .from(customer)
        .where(eq(customer.companyId, companyId))
        .orderBy(asc(customer.position)),
      lastWeekOf(this.db, companyId, this.clock()),
      liveQuestions(this.db, companyId),
    ]);
    return customers.map((row) =>
      customerSummary(
        row,
        lastWeek.filter(({ customerId }) => customerId === row.id),
        live.filter(({ customerId }) => customerId === row.id),
        ownerId,
      ),
    );
  }

  async page({ companyId, id: ownerId }: SignedIn, id: string): Promise<CustomerPage> {
    const row = await this.row(companyId, id);
    const [past, lastWeek, live, emails, isExample, deals, notes, members, topics] =
      await Promise.all([
        this.db
          .select()
          .from(pastQuestion)
          .where(eq(pastQuestion.customerId, id))
          .orderBy(asc(pastQuestion.askedAt)),
        lastWeekOf(this.db, companyId, this.clock()),
        liveQuestions(this.db, companyId, aboutCustomer(id)),
        emailsWhere(this.db, eq(email.customerId, id), this.clock()),
        this.isExample(companyId),
        dealsFor(this.db, companyId, ownerId, eq(deal.customerId, id)),
        this.db.select().from(note).where(eq(note.customerId, id)),
        this.db.select().from(member).where(eq(member.companyId, companyId)),
        this.db.select().from(topic).where(eq(topic.companyId, companyId)),
      ]);
    return customerPage({
      row,
      past,
      lastWeek: lastWeek.filter(({ customerId }) => customerId === id),
      live,
      emails,
      canSend: !isExample,
      ownerId,
      deals,
      notes,
      people: new Map(members.map((one) => [one.id, one.id === ownerId ? 'You' : one.name])),
      questions: new Map(topics.map((one) => [one.id, one.question])),
    });
  }

  async add(me: SignedIn, details: CustomerDetails): Promise<CustomerPage> {
    const [id = ''] = await this.insert(me, [details]);
    return this.page(me, id);
  }

  async import(me: SignedIn, rows: readonly CustomerDetails[]): Promise<ImportResult> {
    const known = await this.db
      .select({ name: customer.name, phone: customer.phone, email: customer.email })
      .from(customer)
      .where(eq(customer.companyId, me.companyId));
    const fresh = newCustomersOnly(known, rows);
    if (fresh.length > 0) {
      await this.insert(me, fresh);
    }
    return { added: fresh.length, alreadyHere: rows.length - fresh.length };
  }

  async change(me: SignedIn, id: string, details: CustomerDetails): Promise<CustomerPage> {
    await this.update(me, id, details);
    return this.page(me, id);
  }

  async archive(me: SignedIn, id: string, isArchived: boolean): Promise<CustomerPage> {
    await this.update(me, id, { archivedAt: isArchived ? this.clock() : null });
    return this.page(me, id);
  }

  async write(me: SignedIn, id: string, words: string): Promise<CustomerPage> {
    await this.row(me.companyId, id);
    await checkRoom(this.db, note, me.companyId, mostNotes);
    await this.db.insert(note).values({
      companyId: me.companyId,
      customerId: id,
      writtenBy: me.id,
      words,
      writtenAt: this.clock(),
    });
    return this.page(me, id);
  }

  private async insert(
    { companyId }: SignedIn,
    rows: readonly CustomerDetails[],
  ): Promise<string[]> {
    await checkRoom(this.db, customer, companyId, mostCustomers, rows.length);
    const [last] = await this.db
      .select({ position: max(customer.position) })
      .from(customer)
      .where(eq(customer.companyId, companyId));
    const next = (last?.position ?? -1) + 1;
    const since = this.clock();
    const added = await this.db
      .insert(customer)
      .values(
        rows.map((details, index) => ({
          ...details,
          companyId,
          since,
          position: next + index,
          agreed: [],
          open: [],
        })),
      )
      .returning({ id: customer.id });
    return added.map(({ id }) => id);
  }

  private async update(
    { companyId }: SignedIn,
    id: string,
    changes: Partial<typeof customer.$inferInsert>,
  ): Promise<void> {
    await this.db
      .update(customer)
      .set(changes)
      .where(and(eq(customer.id, id), eq(customer.companyId, companyId)));
  }

  private async isExample(companyId: string): Promise<boolean> {
    const [found] = await this.db
      .select({ isExample: company.isExample })
      .from(company)
      .where(eq(company.id, companyId));
    return found?.isExample ?? true;
  }

  private async row(companyId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(customer)
      .where(and(eq(customer.id, id), eq(customer.companyId, companyId)));
    if (!row) {
      throw new NotFoundException('We do not know this customer.');
    }
    return row;
  }
}
