import { z } from 'zod';
import { limitSchema } from './company.js';

export const askSchema = z.object({
  id: z.uuid(),
  words: z.string().trim().min(3).max(400),
  customerId: z.uuid().nullable().optional(),
  amount: z.number().nonnegative().max(1_000_000).optional(),
});

export const proofSchema = z.object({
  ruleId: z.uuid(),
  version: z.int(),
  limit: limitSchema.nullable(),
  setBy: z.string(),
  setAt: z.iso.datetime(),
  learnedFrom: z.int(),
});

export const givenAnswerSchema = z.object({
  isYes: z.boolean(),
  words: z.string().nullable(),
  by: z.string(),
  at: z.iso.datetime(),
  proof: proofSchema.nullable(),
});

export const liveQuestionSchema = z.object({
  id: z.uuid(),
  words: z.string(),
  customerId: z.uuid().nullable(),
  topicId: z.uuid().nullable(),
  amount: z.number().nullable(),
  askedBy: z.uuid(),
  askedAt: z.iso.datetime(),
  waitsFor: z.array(z.uuid()),
  reason: z
    .enum([
      'noRule',
      'ruleEnded',
      'rulesDisagree',
      'amountUnclear',
      'outsideLimit',
      'personDecides',
    ])
    .nullable(),
  limit: limitSchema.nullable(),
  deal: z
    .object({ id: z.uuid(), title: z.string(), amount: z.int(), price: z.number().nullable() })
    .nullable(),
  answer: givenAnswerSchema.nullable(),
  message: z.object({ words: z.string(), by: z.uuid(), at: z.iso.datetime() }).nullable(),
});

export const askResultSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('asked'), question: liveQuestionSchema }),
  z.object({
    kind: z.literal('needsDetail'),
    missing: z.enum(['customer', 'amount']),
    topicId: z.uuid().nullable(),
    customerId: z.uuid().nullable(),
  }),
]);

export const answerSchema = z.object({
  isYes: z.boolean(),
  words: z.string().trim().max(400).nullable(),
  message: z.string().trim().min(1).max(600).nullable(),
});

export const messageSchema = z.object({ words: z.string().trim().min(1).max(600) });

export type Ask = z.infer<typeof askSchema>;
export type AskResult = z.infer<typeof askResultSchema>;
export type LiveQuestion = z.infer<typeof liveQuestionSchema>;
export type GivenAnswer = z.infer<typeof givenAnswerSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Message = z.infer<typeof messageSchema>;
