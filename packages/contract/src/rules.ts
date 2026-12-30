import { z } from 'zod';
import { decidersSchema, limitSchema } from './company.js';

const spokenSchema = z.string().trim().min(3).max(400);
const topicQuestionSchema = z.string().trim().min(5).max(120);

export const readRuleSchema = z.object({
  about: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('topic'), topicId: z.uuid() }),
    z.object({ kind: z.literal('newQuestion'), question: topicQuestionSchema }),
  ]),
  spoken: spokenSchema,
});

export const ruleDraftSchema = z.object({
  limit: limitSchema.nullable(),
  answer: z.string().nullable(),
  deciders: decidersSchema,
  validUntil: z.iso.datetime(),
  readBy: z.enum(['ai', 'code']),
  unclear: z.enum(['twoNumbers']).nullable(),
});

export const turnOnRuleSchema = z.object({
  about: readRuleSchema.shape.about,
  customerId: z.uuid().nullable(),
  limit: limitSchema.nullable(),
  answer: z.string().trim().min(1).max(400).nullable(),
  deciders: decidersSchema,
  validUntil: z.iso.datetime(),
  spoken: spokenSchema,
});

export type RuleAbout = z.infer<typeof readRuleSchema>['about'];
export type ReadRule = z.infer<typeof readRuleSchema>;
export type RuleDraft = z.infer<typeof ruleDraftSchema>;
export type TurnOnRule = z.infer<typeof turnOnRuleSchema>;
