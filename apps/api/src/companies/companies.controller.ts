import {
  openCompanySchema,
  type Company,
  type OpenCompany,
  type Session,
} from '@ask-once/contract';
import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { ForEveryone, Me } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { CompaniesService } from './companies.service.js';

@Controller('api')
export class CompaniesController {
  constructor(@Inject(CompaniesService) private readonly companies: CompaniesService) {}

  @ForEveryone()
  @Post('companies')
  open(@Body(new Validated(openCompanySchema)) request: OpenCompany): Promise<Session> {
    return this.companies.open(request);
  }

  @Get('company')
  view(@Me() me: SignedIn): Promise<Company> {
    return this.companies.view(me);
  }
}
