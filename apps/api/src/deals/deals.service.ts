import type { Deal, DealDetails, MoveDeal } from '@ask-once/contract';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { checkCustomer, checkMember, checkRoom } from '../db/checks.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { customer, deal } from '../db/schema.js';
import { dealsFor } from './deals.queries.js';

const mostDeals = 500;

@Injectable()
export class DealsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  all({ companyId, id }: SignedIn): Promise<Deal[]> {
    return dealsFor(this.db, companyId, id);
  }

  async add(me: SignedIn, details: DealDetails): Promise<Deal> {
    await this.check(me, details);
    await checkRoom(this.db, deal, me.companyId, mostDeals);
    const now = this.clock();
    const [added] = await this.db
      .insert(deal)
      .values({ ...details, companyId: me.companyId, stage: 'new', createdAt: now, movedAt: now })
      .returning({ id: deal.id });
    return this.get(me, added?.id ?? '');
  }

  async change(me: SignedIn, id: string, details: DealDetails): Promise<Deal> {
    await this.check(me, details);
    await this.db.update(deal).set(details).where(ownDeal(me, id));
    return this.get(me, id);
  }

  async move(me: SignedIn, id: string, { stage, lostBecause }: MoveDeal): Promise<Deal> {
    const before = await this.get(me, id);
    const now = this.clock();
    await this.db.transaction(async (tx) => {
      await tx
        .update(deal)
        .set({
          stage,
          lostBecause: stage === 'lost' ? lostBecause : null,
          ...(stage === before.stage ? {} : { movedAt: now }),
        })
        .where(ownDeal(me, id));
      if (stage === 'won') {
        await tx
          .update(customer)
          .set({ kind: 'customer', since: now })
          .where(and(eq(customer.id, before.customerId), eq(customer.kind, 'lead')));
      }
    });
    return this.get(me, id);
  }

  async remove(me: SignedIn, id: string): Promise<void> {
    await this.db.delete(deal).where(ownDeal(me, id));
  }

  private async get({ companyId, id: memberId }: SignedIn, id: string): Promise<Deal> {
    const [found] = await dealsFor(this.db, companyId, memberId, eq(deal.id, id));
    if (!found) {
      throw new NotFoundException('We do not know this deal.');
    }
    return found;
  }

  private async check({ companyId }: SignedIn, details: DealDetails): Promise<void> {
    await checkCustomer(this.db, companyId, details.customerId);
    await checkMember(this.db, companyId, details.assignedTo);
  }
}

function ownDeal({ companyId }: SignedIn, id: string) {
  return and(eq(deal.id, id), eq(deal.companyId, companyId));
}
