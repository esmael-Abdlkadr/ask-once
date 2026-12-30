import { z } from 'zod';

export type GooglePerson = { googleId: string; email: string; name: string };

const issuers = ['https://accounts.google.com', 'accounts.google.com'];

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean(),
  given_name: z.string().optional(),
  name: z.string().optional(),
});

export function personIn(idToken: string, clientId: string, now: Date): GooglePerson {
  const claims = claimsSchema.parse(claimsOf(idToken));
  const isForUs = issuers.includes(claims.iss) && claims.aud === clientId;
  if (!isForUs || claims.exp * 1000 <= now.getTime() || !claims.email_verified) {
    throw new Error('This Google answer is not for us.');
  }
  return {
    googleId: claims.sub,
    email: claims.email,
    name: claims.given_name ?? claims.name ?? 'Owner',
  };
}

function claimsOf(idToken: string): unknown {
  const [, claims = ''] = idToken.split('.');
  return JSON.parse(Buffer.from(claims, 'base64url').toString('utf8'));
}
