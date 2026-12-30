import { z } from 'zod';

export const pastQuestionSchema = z.object({
  id: z.uuid(),
  customerId: z.uuid(),
  topicId: z.uuid().nullable(),
  askedBy: z.uuid(),
  amount: z.number().nullable(),
  askedAt: z.iso.datetime(),
  answeredAt: z.iso.datetime(),
  words: z.string(),
  answer: z.string(),
});

export const weekSchema = z.object({
  startsAt: z.iso.datetime(),
  days: z.int().positive(),
  questions: z.array(pastQuestionSchema),
});

export const weeksSchema = z.array(weekSchema);

export type PastQuestion = z.infer<typeof pastQuestionSchema>;
export type Week = z.infer<typeof weekSchema>;
