import {
  customerDetailsSchema,
  type CustomerDetails,
  type CustomerKind,
  type CustomerSummary,
} from '@ask-once/contract';
import { writeTable } from './read-table';

export const fields = [
  { key: 'name', label: 'Name', words: ['name', 'full name', 'customer', 'first name', 'company'] },
  { key: 'lastName', label: 'Last name', words: ['last name', 'surname', 'family name'] },
  { key: 'phone', label: 'Phone', words: ['phone', 'mobile', 'telephone', 'tel'] },
  { key: 'email', label: 'Email', words: ['email', 'e-mail', 'mail'] },
  { key: 'address', label: 'Address', words: ['address', 'street'] },
  { key: 'about', label: 'About', words: ['about', 'notes', 'note', 'description', 'service'] },
] as const;

export type FieldKey = (typeof fields)[number]['key'];
export type Columns = Record<FieldKey, number | null>;
export type ReadCustomers = {
  customers: CustomerDetails[];
  problems: { line: number; reason: string }[];
};

const exampleRows = [
  ['Name', 'Phone', 'Email', 'Address', 'Notes'],
  ['Laura Stone', '+1 212 555 0171', 'laura.stone@example.com', '4 Mill Road', 'Flat, two cats'],
  ['Kofi Mensah', '+1 212 555 0172', 'kofi@example.com', '18 Garden Street', 'Small gym'],
  ['Sofia Rossi', '+1 212 555 0173', 'sofia@example.com', '7 Lake View', 'House, every week'],
  ['Green Table Café', '+1 212 555 0174', 'hello@greentable.example', '2 Market Square', 'Café'],
  ['Maria', '+1 212 555 0110', 'maria@example.com', '', 'She is already in the list'],
];

export const exampleFile = writeTable(exampleRows);

export function guessColumns(headers: readonly string[]): Columns {
  const names = headers.map((header) => header.toLowerCase().trim());
  const columnOf = (key: FieldKey): number | null => {
    const words = fields.find((field) => field.key === key)?.words ?? [];
    const exact = words.map((word) => names.indexOf(word)).find((index) => index >= 0);
    const close = names.findIndex((name) => words.some((word) => name.includes(word)));
    return exact ?? (close >= 0 && key !== 'name' ? close : null);
  };
  return {
    name: columnOf('name'),
    lastName: columnOf('lastName'),
    phone: columnOf('phone'),
    email: columnOf('email'),
    address: columnOf('address'),
    about: columnOf('about'),
  };
}

export function readCustomers(
  rows: readonly (readonly string[])[],
  columns: Columns,
  kind: CustomerKind,
): ReadCustomers {
  const read: ReadCustomers = { customers: [], problems: [] };
  rows.forEach((row, index) => {
    const cell = (key: FieldKey) => row[columns[key] ?? -1] ?? '';
    const result = customerDetailsSchema.safeParse({
      name: `${cell('name')} ${cell('lastName')}`,
      about: cell('about'),
      kind,
      phone: cell('phone'),
      email: cell('email'),
      address: cell('address'),
    });
    if (result.success) {
      read.customers.push(result.data);
    } else {
      const reason = result.error.issues[0]?.message ?? 'This line is not right.';
      read.problems.push({ line: index + 2, reason });
    }
  });
  return read;
}

export function customersFile(customers: readonly CustomerSummary[]): string {
  return writeTable([
    ['Name', 'Type', 'Phone', 'Email', 'Address', 'About', 'Since'],
    ...customers.map(({ name, kind, phone, email, address, about, since }) => [
      name,
      kind,
      phone ?? '',
      email ?? '',
      address ?? '',
      about,
      since.slice(0, 10),
    ]),
  ]);
}
