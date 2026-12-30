import {
  archiveSchema,
  customerDetailsSchema,
  importSchema,
  noteSchema,
  type Archive,
  type CustomerDetails,
  type CustomerPage,
  type CustomerSummary,
  type Import,
  type ImportResult,
  type Note,
} from '@ask-once/contract';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { CustomersService } from './customers.service.js';

@OwnerOnly()
@Controller('api/customers')
export class CustomersController {
  constructor(@Inject(CustomersService) private readonly customers: CustomersService) {}

  @Get()
  all(@Me() me: SignedIn): Promise<CustomerSummary[]> {
    return this.customers.all(me);
  }

  @Get(':id')
  one(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<CustomerPage> {
    return this.customers.page(me, id);
  }

  @Post()
  add(
    @Me() me: SignedIn,
    @Body(new Validated(customerDetailsSchema)) details: CustomerDetails,
  ): Promise<CustomerPage> {
    return this.customers.add(me, details);
  }

  @Post('import')
  @HttpCode(200)
  import(
    @Me() me: SignedIn,
    @Body(new Validated(importSchema)) { customers }: Import,
  ): Promise<ImportResult> {
    return this.customers.import(me, customers);
  }

  @Put(':id')
  change(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(customerDetailsSchema)) details: CustomerDetails,
  ): Promise<CustomerPage> {
    return this.customers.change(me, id, details);
  }

  @Put(':id/archive')
  archive(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(archiveSchema)) { isArchived }: Archive,
  ): Promise<CustomerPage> {
    return this.customers.archive(me, id, isArchived);
  }

  @Post(':id/notes')
  @HttpCode(200)
  write(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(noteSchema)) { words }: Note,
  ): Promise<CustomerPage> {
    return this.customers.write(me, id, words);
  }
}
