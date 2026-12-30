import {
  googleReturnSchema,
  googleSignInSchema,
  type GooglePage,
  type GoogleResult,
  type GoogleReturn,
  type GoogleSignIn,
  type GoogleStatus,
} from '@ask-once/contract';
import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ForEveryone, Me, OwnerOnly } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { GoogleService, type StartedVisit } from './google.service.js';
import { visitMinutes } from './visit.js';

const cookieName = 'ask-once-google';
const cookiePath = '/api/google';

@Controller('api/google')
export class GoogleController {
  constructor(@Inject(GoogleService) private readonly google: GoogleService) {}

  @ForEveryone()
  @Get()
  status(): GoogleStatus {
    return { isReady: this.google.isReady };
  }

  @ForEveryone()
  @Post('sign-in')
  @HttpCode(200)
  signIn(
    @Body(new Validated(googleSignInSchema)) { timeZone }: GoogleSignIn,
    @Res({ passthrough: true }) response: Response,
  ): GooglePage {
    return leave(response, this.google.signIn(timeZone));
  }

  @OwnerOnly()
  @Post('mailbox')
  @HttpCode(200)
  async connectMailbox(
    @Me() me: SignedIn,
    @Res({ passthrough: true }) response: Response,
  ): Promise<GooglePage> {
    return leave(response, await this.google.connectMailbox(me));
  }

  @ForEveryone()
  @Post('return')
  @HttpCode(200)
  finish(
    @Body(new Validated(googleReturnSchema)) answer: GoogleReturn,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<GoogleResult> {
    response.clearCookie(cookieName, { path: cookiePath });
    return this.google.finish(cookieIn(request), answer);
  }
}

function leave(response: Response, { url, locked, isSecure }: StartedVisit): GooglePage {
  response.cookie(cookieName, locked, {
    httpOnly: true,
    maxAge: visitMinutes * 60_000,
    path: cookiePath,
    sameSite: 'lax',
    secure: isSecure,
  });
  return { url };
}

function cookieIn({ headers }: Request): string {
  const start = `${cookieName}=`;
  const found = (headers.cookie ?? '').split('; ').find((cookie) => cookie.startsWith(start));
  return found?.slice(start.length) ?? '';
}
