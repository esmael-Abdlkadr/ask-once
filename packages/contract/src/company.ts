import { z } from 'zod';

export const memberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  title: z.string(),
  role: z.enum(['owner', 'worker']),
});

export const measureSchema = z.object({
  unit: z.enum(['percent', 'dollars', 'hours']),
  bound: z.enum(['atMost', 'atLeast']),
});

export const topicSchema = z.object({
  id: z.uuid(),
  question: z.string(),
  measure: measureSchema.nullable(),
  sayThis: z.string().nullable(),
});

export const limitSchema = measureSchema.extend({ value: z.number().nonnegative().max(1_000_000) });

export const decidersSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('team') }),
  z.object({ kind: z.literal('people'), memberIds: z.array(z.uuid()).min(1) }),
]);

export const ruleSchema = z.object({
  id: z.uuid(),
  topicId: z.uuid(),
  customerId: z.uuid().nullable(),
  version: z.int().positive(),
  limit: limitSchema.nullable(),
  answer: z.string().nullable(),
  deciders: decidersSchema,
  spoken: z.string(),
  learnedFrom: z.int().nonnegative(),
  validUntil: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});

export const companySchema = z.object({
  name: z.string(),
  trade: z.string(),
  timeZone: z.string(),
  me: memberSchema,
  members: z.array(memberSchema),
  topics: z.array(topicSchema),
  customers: z.array(z.object({ id: z.uuid(), name: z.string(), isArchived: z.boolean() })),
  rules: z.array(ruleSchema),
});

export const exampleKeySchema = z.enum(['cleaning', 'repairs', 'solar']);

export const openCompanySchema = z.object({
  example: exampleKeySchema,
  timeZone: z.string().min(1).max(64),
});

export const joinSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z2-9]{8}$/),
});

export const sessionSchema = z.object({ token: z.string(), member: memberSchema });

export const inviteSchema = z.object({ memberId: z.uuid(), code: z.string() });

export type Member = z.infer<typeof memberSchema>;
export type Measure = z.infer<typeof measureSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type Limit = z.infer<typeof limitSchema>;
export type Deciders = z.infer<typeof decidersSchema>;
export type Rule = z.infer<typeof ruleSchema>;
export type Company = z.infer<typeof companySchema>;
export type ExampleKey = z.infer<typeof exampleKeySchema>;
export type OpenCompany = z.infer<typeof openCompanySchema>;
export type Join = z.infer<typeof joinSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Invite = z.infer<typeof inviteSchema>;
