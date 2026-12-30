import { z } from 'zod';

export const taskDetailsSchema = z.object({
  words: z.string().trim().min(2, 'Please write what to do.').max(200),
  dueAt: z.iso.datetime(),
  assignedTo: z.uuid(),
  customerId: z.uuid().nullable(),
});

export const taskSchema = taskDetailsSchema.extend({
  id: z.uuid(),
  doneAt: z.iso.datetime().nullable(),
});

export const finishTaskSchema = z.object({ isDone: z.boolean() });

export type TaskDetails = z.infer<typeof taskDetailsSchema>;
export type Task = z.infer<typeof taskSchema>;
export type FinishTask = z.infer<typeof finishTaskSchema>;
