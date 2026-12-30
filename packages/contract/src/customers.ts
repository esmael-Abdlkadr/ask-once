import { z } from 'zod';

export const customerSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  about: z.string(),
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
  story: z.array(
    z.object({ at: z.iso.datetime(), who: z.string(), words: z.string(), isRule: z.boolean() }),
  ),
});

export type CustomerSummary = z.infer<typeof customerSummarySchema>;
export type CustomerPage = z.infer<typeof customerPageSchema>;
