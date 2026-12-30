import {
  readRuleSchema,
  turnOnRuleSchema,
  type ReadRule,
  type Rule,
  type RuleDraft,
  type TurnOnRule,
} from '@ask-once/contract';
import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { RulesService } from './rules.service.js';

@OwnerOnly()
@Controller('api/rules')
export class RulesController {
  constructor(@Inject(RulesService) private readonly rules: RulesService) {}

  @Post('read')
  @HttpCode(200)
  read(
    @Me() me: SignedIn,
    @Body(new Validated(readRuleSchema)) request: ReadRule,
  ): Promise<RuleDraft> {
    return this.rules.read(me, request);
  }

  @Post()
  turnOn(
    @Me() me: SignedIn,
    @Body(new Validated(turnOnRuleSchema)) request: TurnOnRule,
  ): Promise<Rule> {
    return this.rules.turnOn(me, request);
  }

  @Delete(':id')
  @HttpCode(204)
  turnOff(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.rules.turnOff(me, id);
  }
}
