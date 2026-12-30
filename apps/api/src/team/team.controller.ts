import {
  companyDetailsSchema,
  memberDetailsSchema,
  type CompanyDetails,
  type MemberDetails,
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
  Put,
} from '@nestjs/common';
import { Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { TeamService } from './team.service.js';

@OwnerOnly()
@Controller('api')
export class TeamController {
  constructor(@Inject(TeamService) private readonly team: TeamService) {}

  @Put('company')
  @HttpCode(204)
  change(
    @Me() me: SignedIn,
    @Body(new Validated(companyDetailsSchema)) details: CompanyDetails,
  ): Promise<void> {
    return this.team.changeCompany(me, details);
  }

  @Post('members')
  @HttpCode(204)
  add(
    @Me() me: SignedIn,
    @Body(new Validated(memberDetailsSchema)) details: MemberDetails,
  ): Promise<void> {
    return this.team.add(me, details);
  }

  @Delete('members/:id')
  @HttpCode(204)
  remove(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.team.remove(me, id);
  }
}
