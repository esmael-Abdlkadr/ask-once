import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccessGuard } from './access/access.guard.js';
import { SessionsController } from './access/sessions.controller.js';
import { ClockModule } from './clock.js';
import { CompaniesController } from './companies/companies.controller.js';
import { CompaniesService } from './companies/companies.service.js';
import { CustomersController } from './customers/customers.controller.js';
import { CustomersService } from './customers/customers.service.js';
import { DbModule } from './db/db.module.js';
import { DealsController } from './deals/deals.controller.js';
import { DealsService } from './deals/deals.service.js';
import { EmailsController } from './emails/emails.controller.js';
import { EmailsService } from './emails/emails.service.js';
import { MailboxService } from './emails/mailbox.service.js';
import { AccountsService } from './google/accounts.service.js';
import { GoogleController } from './google/google.controller.js';
import { GoogleService } from './google/google.service.js';
import { GOOGLE_SETUP, googleSetup } from './google/google-setup.js';
import { QuestionsController } from './questions/questions.controller.js';
import { QuestionsService } from './questions/questions.service.js';
import { Gemini, LANGUAGE_MODEL } from './reading/language-model.js';
import { Reader } from './reading/reader.js';
import { RulesController } from './rules/rules.controller.js';
import { RulesService } from './rules/rules.service.js';
import { readSettings } from './settings.js';
import { TasksController } from './tasks/tasks.controller.js';
import { TasksService } from './tasks/tasks.service.js';
import { TeamController } from './team/team.controller.js';
import { TeamService } from './team/team.service.js';
import { WeeksController } from './weeks/weeks.controller.js';

@Module({
  imports: [ClockModule, DbModule],
  controllers: [
    CompaniesController,
    CustomersController,
    DealsController,
    EmailsController,
    GoogleController,
    QuestionsController,
    RulesController,
    SessionsController,
    TasksController,
    TeamController,
    WeeksController,
  ],
  providers: [
    AccountsService,
    CompaniesService,
    CustomersService,
    DealsService,
    EmailsService,
    GoogleService,
    MailboxService,
    QuestionsService,
    Reader,
    RulesService,
    TasksService,
    TeamService,
    { provide: GOOGLE_SETUP, useFactory: () => googleSetup(readSettings()) },
    {
      provide: LANGUAGE_MODEL,
      useFactory: () => {
        const { GEMINI_API_KEY } = readSettings();
        return GEMINI_API_KEY ? new Gemini(GEMINI_API_KEY) : null;
      },
    },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
