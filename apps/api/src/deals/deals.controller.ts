import {
  dealDetailsSchema,
  moveDealSchema,
  type Deal,
  type DealDetails,
  type MoveDeal,
} from '@ask-once/contract';
import {
  Body,
  Controller,
  Delete,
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
import { DealsService } from './deals.service.js';

@OwnerOnly()
@Controller('api/deals')
export class DealsController {
  constructor(@Inject(DealsService) private readonly deals: DealsService) {}

  @Get()
  all(@Me() me: SignedIn): Promise<Deal[]> {
    return this.deals.all(me);
  }

  @Post()
  add(
    @Me() me: SignedIn,
    @Body(new Validated(dealDetailsSchema)) details: DealDetails,
  ): Promise<Deal> {
    return this.deals.add(me, details);
  }

  @Put(':id')
  change(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(dealDetailsSchema)) details: DealDetails,
  ): Promise<Deal> {
    return this.deals.change(me, id, details);
  }

  @Put(':id/stage')
  move(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(moveDealSchema)) request: MoveDeal,
  ): Promise<Deal> {
    return this.deals.move(me, id, request);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.deals.remove(me, id);
  }
}
