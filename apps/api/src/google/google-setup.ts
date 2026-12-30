import { Google } from './google.js';
import { Vault } from './vault.js';
import type { Settings } from '../settings.js';

export const GOOGLE_SETUP = Symbol('GOOGLE_SETUP');

export type GoogleSetup = { google: Google; vault: Vault; isSecure: boolean };

const returnPath = '/google';

export function googleSetup({
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  SECRET_KEY,
  PUBLIC_URL,
  PRETEND_GOOGLE_URL,
}: Settings): GoogleSetup | null {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !SECRET_KEY) {
    return null;
  }
  return {
    google: new Google({
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      returnUrl: new URL(returnPath, PUBLIC_URL).href,
      pretendUrl: PRETEND_GOOGLE_URL && new URL(PRETEND_GOOGLE_URL).origin,
    }),
    vault: new Vault(SECRET_KEY),
    isSecure: PUBLIC_URL.startsWith('https://'),
  };
}
