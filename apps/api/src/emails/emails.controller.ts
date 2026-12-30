import { writeEmailSchema, type Email, type WriteEmail } from '@ask-once/contract';
import { Body, Controller, Delete, HttpCode, Inject, Post } from '@nestjs/common';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { EmailsService } from './emails.service.js';
import { MailboxService } from './mailbox.service.js';

@OwnerOnly()
@Controller('api')
export class EmailsController {
  constructor(
    @Inject(EmailsService) private readonly emails: EmailsService,
    @Inject(MailboxService) private readonly mailboxes: MailboxService,
  ) {}

  @Post('emails')
  @HttpCode(200)
  send(
    @Me() me: SignedIn,
    @Body(new Validated(writeEmailSchema)) request: WriteEmail,
  ): Promise<Email> {
    return this.emails.send(me, request);
  }

  @Delete('mailbox')
  @HttpCode(204)
  disconnect(@Me() { companyId }: SignedIn): Promise<void> {
    return this.mailboxes.disconnect(companyId);
  }
}
