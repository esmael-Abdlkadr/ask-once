import { z } from 'zod';
import { optionalText } from './text.js';

export const stageSchema = z.enum(['new', 'talking', 'offer', 'won', 'lost']);

export const discountSchema = z.object({
  unit: z.enum(['percent', 'dollars']),
  value: z.number(),
});

export const dealDetailsSchema = z.object({
  customerId: z.uuid(),
  title: z.string().trim().min(2, 'Please write what the deal is about.').max(120),
  amount: z.int('Please write a full number.').nonnegative().max(10_000_000),
  assignedTo: z.uuid(),
});

export const dealSchema = dealDetailsSchema.extend({
  id: z.uuid(),
  stage: stageSchema,
  price: z.number(),
  discount: discountSchema.extend({ isByRule: z.boolean() }).nullable(),
  waitingQuestion: z.string().nullable(),
  lostBecause: z.string().nullable(),
  createdAt: z.iso.datetime(),
  movedAt: z.iso.datetime(),
});

export const moveDealSchema = z.object({ stage: stageSchema, lostBecause: optionalText(200) });

export type Stage = z.infer<typeof stageSchema>;
export type Discount = z.infer<typeof discountSchema>;
export type DealDetails = z.infer<typeof dealDetailsSchema>;
export type Deal = z.infer<typeof dealSchema>;
export type MoveDeal = z.infer<typeof moveDealSchema>;
