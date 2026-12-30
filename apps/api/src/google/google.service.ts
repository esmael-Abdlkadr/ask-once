import type { GoogleResult, GoogleReturn } from '@ask-once/contract';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { SignedIn } from '../access/sessions.queries.js';
import { CLOCK, type Clock } from '../clock.js';
import { isTimeZone } from '../companies/calendar.js';
import { MailboxService } from '../emails/mailbox.service.js';
import { AccountsService } from './accounts.service.js';
import { GoogleProblem, type GoogleGrant } from './google.js';
import { GOOGLE_SETUP, type GoogleSetup } from './google-setup.js';
import { challengeOf, lockVisit, newVisit, readVisit, type Visit } from './visit.js';

const signInScopes = ['openid', 'email', 'profile'];
const sendScope = 'https://www.googleapis.com/auth/gmail.send';

export type StartedVisit = { url: string; locked: string; isSecure: boolean };

@Injectable()
export class GoogleService {
  private readonly logger = new Logger('Google');

  constructor(
    @Inject(GOOGLE_SETUP) private readonly setup: GoogleSetup | null,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(MailboxService) private readonly mailboxes: MailboxService,
  ) {}

  get isReady(): boolean {
    return this.setup !== null;
  }

  signIn(timeZone: string): StartedVisit {
    if (!isTimeZone(timeZone)) {
      throw new BadRequestException('We do not know this time zone.');
    }
    return this.start({ kind: 'signIn', timeZone }, signInScopes);
  }

  async connectMailbox(me: SignedIn): Promise<StartedVisit> {
    const { email, companyId } = await this.accounts.accountOf(me.id);
    if (companyId !== me.companyId) {
      throw new ForbiddenException('An example company cannot send email.');
    }
    return this.start({ kind: 'mailbox', memberId: me.id }, [...signInScopes, sendScope], email);
  }

  async finish(locked: string, { code, state }: GoogleReturn): Promise<GoogleResult> {
    const { google, vault } = this.ready();
    const visit = readVisit(vault, locked, state, this.clock());
    if (!visit) {
      throw new BadRequestException('This took too long. Please start again.');
    }
    const grant = await google
      .exchange(code, visit.verifier, this.clock())
      .catch((error: unknown) => {
        this.logger.warn(error instanceof GoogleProblem ? error.message : 'The answer was wrong.');
        throw new BadRequestException('Google did not say yes. Please try again.');
      });
    return visit.goal.kind === 'signIn'
      ? this.accounts.signIn(grant.person, visit.goal.timeZone)
      : this.keepMailbox(visit.goal.memberId, grant);
  }

  private async keepMailbox(
    memberId: string,
    { person, scopes, refreshToken }: GoogleGrant,
  ): Promise<GoogleResult> {
    if (!scopes.includes(sendScope) || !refreshToken) {
      throw new BadRequestException(
        'Google did not allow us to send email. Please try again and tick the box for sending.',
      );
    }
    const { companyId } = await this.accounts.accountOf(memberId);
    await this.mailboxes.connect(companyId, person.email, refreshToken);
    return { kind: 'mailboxConnected', address: person.email };
  }

  private start(goal: Visit['goal'], scopes: readonly string[], hint?: string): StartedVisit {
    const { google, vault, isSecure } = this.ready();
    const visit = newVisit(goal, this.clock());
    return {
      isSecure,
      locked: lockVisit(vault, visit),
      url: google.pageFor({
        scopes,
        state: visit.state,
        challenge: challengeOf(visit),
        keepsAccess: goal.kind === 'mailbox',
        ...(hint ? { hint } : {}),
      }),
    };
  }

  private ready(): GoogleSetup {
    if (!this.setup) {
      throw new ServiceUnavailableException('Google sign-in is not set up here.');
    }
    return this.setup;
  }
}
