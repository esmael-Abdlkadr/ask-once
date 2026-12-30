import type { CustomerDetails } from '@ask-once/contract';

type Contact = Pick<CustomerDetails, 'name' | 'phone' | 'email'>;

const shortestPhone = 7;

export function newCustomersOnly<Row extends Contact>(
  known: readonly Contact[],
  rows: readonly Row[],
): Row[] {
  const seen = new Set(known.flatMap(keysOf));
  const seenNames = new Set(known.map(nameKey));
  return rows.filter((row) => {
    const keys = keysOf(row);
    const isKnown =
      keys.length > 0 ? keys.some((key) => seen.has(key)) : seenNames.has(nameKey(row));
    keys.forEach((key) => seen.add(key));
    seenNames.add(nameKey(row));
    return !isKnown;
  });
}

function keysOf({ phone, email }: Contact): string[] {
  const digits = phone?.replace(/\D/g, '') ?? '';
  return [
    ...(email ? [`email ${email.toLowerCase()}`] : []),
    ...(digits.length >= shortestPhone ? [`phone ${digits}`] : []),
  ];
}

function nameKey({ name }: Contact): string {
  return name.trim().toLowerCase();
}
