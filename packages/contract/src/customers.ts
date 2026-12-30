import { z } from 'zod';
import { emailSchema } from './emails.js';
import { optionalText } from './text.js';

export const customersInOneFile = 500;

export const customerKindSchema = z.enum(['lead', 'customer']);

export const customerDetailsSchema = z.object({
  name: z.string().trim().min(1, 'Please write a name.').max(80),
  about: z.string().trim().max(160),
  kind: customerKindSchema,
  phone: optionalText(40),
  email: optionalText(160).pipe(z.email('This email address is not right.').nullable()),
  address: optionalText(200),
});

export const customerSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  about: z.string(),
  kind: customerKindSchema,
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  isArchived: z.boolean(),
  since: z.iso.datetime(),
  waitedMs: z.number(),
  openForOwner: z.int(),
});

export const customerPageSchema = customerSummarySchema.extend({
  agreed: z.array(z.object({ text: z.string(), proof: z.string() })),
  open: z.array(
    z.object({
      text: z.string(),
      waitingFor: z.enum(['owner', 'team', 'customer']),
      since: z.iso.datetime(),
    }),
  ),
  emails: z.array(emailSchema),
  notSent: z.array(z.object({ questionId: z.uuid(), by: z.string(), words: z.string() })),
  story: z.array(
    z.object({ at: z.iso.datetime(), who: z.string(), words: z.string(), isRule: z.boolean() }),
  ),
});

export const archiveSchema = z.object({ isArchived: z.boolean() });

export const noteSchema = z.object({ words: z.string().trim().min(1).max(600) });

export const importSchema = z.object({
  customers: z.array(customerDetailsSchema).min(1).max(customersInOneFile),
});

export const importResultSchema = z.object({ added: z.int(), alreadyHere: z.int() });

export type CustomerKind = z.infer<typeof customerKindSchema>;
export type CustomerDetails = z.infer<typeof customerDetailsSchema>;
export type CustomerSummary = z.infer<typeof customerSummarySchema>;
export type CustomerPage = z.infer<typeof customerPageSchema>;
export type Archive = z.infer<typeof archiveSchema>;
export type Note = z.infer<typeof noteSchema>;
export type Import = z.infer<typeof importSchema>;
export type ImportResult = z.infer<typeof importResultSchema>;
