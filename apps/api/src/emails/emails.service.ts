import type { Email, EmailState, WriteEmail } from '@ask-once/contract';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { and, count, eq, gt } from 'drizzle-orm';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { company, customer, email, question } from '../db/schema.js';
import { GoogleProblem, type ProblemKind } from '../google/google.js';
import { emailsWhere, notSure } from './emails.queries.js';
import { MailboxService } from './mailbox.service.js';
import { mimeOf } from './mime.js';

const mostEmailsInADay = 100;
const dayMs = 24 * 60 * 60 * 1000;

type Ending = { state: EmailState; problem: string | null };

const endings: Record<ProblemKind, Ending> = {
  refused: {
    state: 'failed',
    problem: 'It was not sent. Gmail does not let us in any more. Please connect it again.',
  },
  failed: { state: 'failed', problem: 'It was not sent. Please try again.' },
  unclear: { state: 'unclear', problem: notSure },
};

function isSame(known: Email, { to, subject, words }: WriteEmail): boolean {
  return known.to === to && known.subject === subject && known.words === words;
}

@Injectable()
export class EmailsService {
  private readonly logger = new Logger('Emails');

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MailboxService) private readonly mailboxes: MailboxService,
  ) {}

  async send(me: SignedIn, request: WriteEmail): Promise<Email> {
    const known = await this.find(me, request.id);
    if (known) {
      if (known.state !== 'failed' && !isSame(known, request)) {
        throw new ConflictException(
          'An earlier version of this email is already sent, or it is on its way.',
        );
      }
      return known;
    }
    const from = await this.sender(me);
    await this.checkRequest(me, request);
    const saved = await this.db
      .insert(email)
      .values({
        ...request,
        companyId: me.companyId,
        writtenBy: me.id,
        state: 'sending',
        writtenAt: this.clock(),
      })
      .onConflictDoNothing()
      .returning({ id: email.id });
    if (saved.length === 0) {
      throw new ConflictException('This email is already sent, or it is on its way.');
    }
    const ending = await this.deliver(me, mimeOf({ from, ...request }));
    await this.db.update(email).set(ending).where(eq(email.id, request.id));
    const sent = await this.find(me, request.id);
    if (!sent) {
      throw new NotFoundException('We do not know this email.');
    }
    return sent;
  }

  private async deliver({ companyId }: SignedIn, text: string): Promise<Ending> {
    try {
      await this.mailboxes.send(companyId, text);
      return { state: 'sent', problem: null };
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : 'The email had a problem.');
      return endings[error instanceof GoogleProblem ? error.kind : 'unclear'];
    }
  }

  private async sender({ companyId }: SignedIn): Promise<{ name: string; address: string }> {
    const [found] = await this.db
      .select({ name: company.name, isExample: company.isExample })
      .from(company)
      .where(eq(company.id, companyId));
    if (!found || found.isExample) {
      throw new ForbiddenException('An example company cannot send email.');
    }
    const address = await this.mailboxes.addressOf(companyId);
    if (!address) {
      throw new ConflictException('Please connect your Gmail first.');
    }
    return { name: found.name, address };
  }

  private async checkRequest(
    { companyId }: SignedIn,
    { customerId, questionId, to }: WriteEmail,
  ): Promise<void> {
    const [receiver] = await this.db
      .select({ email: customer.email })
      .from(customer)
      .where(and(eq(customer.id, customerId), eq(customer.companyId, companyId)));
    if (receiver?.email !== to) {
      throw new ConflictException('The email address changed. Please look at it again.');
    }
    if (questionId !== null) {
      const about = await this.db
        .select({ id: question.id })
        .from(question)
        .where(
          and(
            eq(question.id, questionId),
            eq(question.companyId, companyId),
            eq(question.customerId, customerId),
          ),
        );
      if (about.length === 0) {
        throw new BadRequestException('We do not know this question.');
      }
    }
    const [today] = await this.db
      .select({ emails: count() })
      .from(email)
      .where(
        and(
          eq(email.companyId, companyId),
          gt(email.writtenAt, new Date(this.clock().getTime() - dayMs)),
        ),
      );
    if ((today?.emails ?? 0) >= mostEmailsInADay) {
      throw new BadRequestException(`You can send ${mostEmailsInADay} emails in one day.`);
    }
  }

  private async find({ companyId }: SignedIn, id: string): Promise<Email | undefined> {
    const filter = and(eq(email.id, id), eq(email.companyId, companyId));
    const [found] = filter ? await emailsWhere(this.db, filter, this.clock()) : [];
    return found;
  }
}
