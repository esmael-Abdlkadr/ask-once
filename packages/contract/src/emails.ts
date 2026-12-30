import { z } from 'zod';

export const emailStateSchema = z.enum(['sending', 'sent', 'failed', 'unclear']);

export const writeEmailSchema = z.object({
  id: z.uuid(),
  customerId: z.uuid(),
  questionId: z.uuid().nullable(),
  to: z.email('This email address is not right.').max(160),
  subject: z.string().trim().min(1, 'Please write a subject.').max(150),
  words: z.string().trim().min(1, 'Please write the email.').max(5_000),
});

export const emailSchema = z.object({
  id: z.uuid(),
  to: z.string(),
  subject: z.string(),
  words: z.string(),
  by: z.string(),
  at: z.iso.datetime(),
  state: emailStateSchema,
  problem: z.string().nullable(),
});

export type EmailState = z.infer<typeof emailStateSchema>;
export type WriteEmail = z.infer<typeof writeEmailSchema>;
export type Email = z.infer<typeof emailSchema>;
