import {
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { CLOCK, type Clock } from '../clock.js';
import { DATABASE } from '../db/db.module.js';
import type { Database } from '../db/database.js';
import { memberOfToken, type SignedIn } from './sessions.queries.js';

const access = Symbol('access');

type Access = 'everyone' | 'owner';
type SignedRequest = Request & { signedIn?: SignedIn };

export const ForEveryone = () => SetMetadata(access, 'everyone' satisfies Access);
export const OwnerOnly = () => SetMetadata(access, 'owner' satisfies Access);

export const Me = createParamDecorator((_, context): SignedIn => {
  const { signedIn } = context.switchToHttp().getRequest<SignedRequest>();
  if (!signedIn) {
    throw new UnauthorizedException();
  }
  return signedIn;
});

function tokenIn({ headers }: Request): string | undefined {
  return /^Bearer (\S+)$/.exec(headers.authorization ?? '')?.[1];
}

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const needed = this.reflector.getAllAndOverride<Access | undefined>(access, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (needed === 'everyone') {
      return true;
    }
    const request = context.switchToHttp().getRequest<SignedRequest>();
    const token = tokenIn(request);
    const signedIn = token ? await memberOfToken(this.db, token, this.clock()) : undefined;
    if (!signedIn) {
      throw new UnauthorizedException('Please open the company again.');
    }
    if (needed === 'owner' && signedIn.role !== 'owner') {
      throw new ForbiddenException('Only the owner can do this.');
    }
    request.signedIn = signedIn;
    return true;
  }
}
