import { randomUUID } from 'node:crypto';

export type Ids = ReadonlyMap<string, string>;

export function idsFor(items: readonly { key: string }[]): Ids {
  return new Map(items.map(({ key }) => [key, randomUUID()]));
}

export function idOf(ids: Ids, key: string): string {
  const id = ids.get(key);
  if (!id) {
    throw new Error(`The example has no "${key}".`);
  }
  return id;
}
