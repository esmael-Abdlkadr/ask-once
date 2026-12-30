import {
  answerSchema,
  askSchema,
  messageSchema,
  type Answer,
  type Ask,
  type AskResult,
  type LiveQuestion,
  type Message,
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
} from '@nestjs/common';
import { Me } from '../access/access.guard.js';
import type { SignedIn } from '../access/sessions.queries.js';
import { Validated } from '../validated.js';
import { QuestionsService } from './questions.service.js';

@Controller('api/questions')
export class QuestionsController {
  constructor(@Inject(QuestionsService) private readonly questions: QuestionsService) {}

  @Post()
  @HttpCode(200)
  ask(@Me() me: SignedIn, @Body(new Validated(askSchema)) request: Ask): Promise<AskResult> {
    return this.questions.ask(me, request);
  }

  @Get('mine')
  mine(@Me() me: SignedIn): Promise<LiveQuestion[]> {
    return this.questions.askedBy(me);
  }

  @Get('waiting')
  waiting(@Me() me: SignedIn): Promise<LiveQuestion[]> {
    return this.questions.waitingFor(me);
  }

  @Get(':id')
  one(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<LiveQuestion> {
    return this.questions.get(me, id);
  }

  @Post(':id/answer')
  @HttpCode(200)
  answer(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(answerSchema)) request: Answer,
  ): Promise<LiveQuestion> {
    return this.questions.answer(me, id, request);
  }

  @Post(':id/message')
  @HttpCode(200)
  write(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(messageSchema)) request: Message,
  ): Promise<LiveQuestion> {
    return this.questions.write(me, id, request);
  }
}
