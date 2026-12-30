import { z } from 'zod';
import { sessionSchema } from './company.js';

export const googleStatusSchema = z.object({ isReady: z.boolean() });

export const googleSignInSchema = z.object({ timeZone: z.string().min(1).max(64) });

export const googlePageSchema = z.object({ url: z.url() });

export const googleReturnSchema = z.object({
  code: z.string().min(1).max(2_000),
  state: z.string().min(1).max(200),
});

export const googleResultSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('signedIn'), session: sessionSchema, isNew: z.boolean() }),
  z.object({ kind: z.literal('mailboxConnected'), address: z.string() }),
]);

export type GoogleStatus = z.infer<typeof googleStatusSchema>;
export type GoogleSignIn = z.infer<typeof googleSignInSchema>;
export type GooglePage = z.infer<typeof googlePageSchema>;
export type GoogleReturn = z.infer<typeof googleReturnSchema>;
export type GoogleResult = z.infer<typeof googleResultSchema>;
