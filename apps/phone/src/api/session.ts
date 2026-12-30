import { sessionSchema, type Session } from '@ask-once/contract';
import { useSyncExternalStore } from 'react';
import { secretStore } from './secret-store';

const storageKey = 'ask-once.session';
const listeners = new Set<() => void>();
let session = readSaved();

function readSaved(): Session | null {
  const saved = secretStore.read(storageKey);
  if (!saved) {
    return null;
  }
  const { success, data } = sessionSchema.safeParse(JSON.parse(saved));
  return success ? data : null;
}

export function currentSession(): Session | null {
  return session;
}

export function changeSession(next: Session | null): void {
  session = next;
  if (next) {
    secretStore.save(storageKey, JSON.stringify(next));
  } else {
    secretStore.remove(storageKey);
  }
  listeners.forEach((listener) => {
    listener();
  });
}

export function useSession(): Session | null {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, currentSession);
}
