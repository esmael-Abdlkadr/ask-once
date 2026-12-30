import {
  finishTaskSchema,
  taskDetailsSchema,
  type FinishTask,
  type Task,
  type TaskDetails,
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
import { TasksService } from './tasks.service.js';

@Controller('api/tasks')
export class TasksController {
  constructor(@Inject(TasksService) private readonly tasks: TasksService) {}

  @Get()
  all(@Me() me: SignedIn): Promise<Task[]> {
    return this.tasks.all(me);
  }

  @OwnerOnly()
  @Post()
  add(
    @Me() me: SignedIn,
    @Body(new Validated(taskDetailsSchema)) details: TaskDetails,
  ): Promise<Task> {
    return this.tasks.add(me, details);
  }

  @OwnerOnly()
  @Put(':id')
  change(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(taskDetailsSchema)) details: TaskDetails,
  ): Promise<Task> {
    return this.tasks.change(me, id, details);
  }

  @Put(':id/done')
  finish(
    @Me() me: SignedIn,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new Validated(finishTaskSchema)) { isDone }: FinishTask,
  ): Promise<Task> {
    return this.tasks.finish(me, id, isDone);
  }

  @OwnerOnly()
  @Delete(':id')
  @HttpCode(204)
  remove(@Me() me: SignedIn, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.tasks.remove(me, id);
  }
}
