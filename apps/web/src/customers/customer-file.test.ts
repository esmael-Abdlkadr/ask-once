import { describe, expect, it } from 'vitest';
import { exampleFile, guessColumns, readCustomers } from './customer-file';
import { readTable, writeTable } from './read-table';

describe('a table file', () => {
  it('keeps commas, quotes and new lines inside a cell', () => {
    const rows = [
      ['Name', 'Notes'],
      ['Stone, Laura', 'She says "hi"\nand has a dog'],
    ];
    expect(readTable(writeTable(rows))).toEqual(rows);
  });

  it('reads files from Excel with semicolons', () => {
    expect(readTable('\uFEFFName;Phone\r\nKofi;"+1;2"\r\n\r\n')).toEqual([
      ['Name', 'Phone'],
      ['Kofi', '+1;2'],
    ]);
  });

  it('does not write a formula, but keeps a phone number', () => {
    expect(writeTable([['=1+1', '+1 (212) 555-0171']])).toBe("'=1+1,+1 (212) 555-0171");
  });
});

describe('customers from a file', () => {
  it('finds the columns and reads the example', () => {
    const [headers = [], ...rows] = readTable(exampleFile);
    const columns = guessColumns(headers);
    expect(columns).toMatchObject({ name: 0, lastName: null, phone: 1, email: 2, about: 4 });
    const { customers, problems } = readCustomers(rows, columns, 'lead');
    expect(problems).toEqual([]);
    expect(customers[0]).toEqual({
      name: 'Laura Stone',
      about: 'Flat, two cats',
      kind: 'lead',
      phone: '+1 212 555 0171',
      email: 'laura.stone@example.com',
      address: '4 Mill Road',
    });
  });

  it('puts first and last name together', () => {
    const columns = guessColumns(['First Name', 'Last Name', 'E-mail 1']);
    const { customers } = readCustomers([['Ada', 'Hill', 'ada@example.com']], columns, 'customer');
    expect(customers[0]).toMatchObject({ name: 'Ada Hill', email: 'ada@example.com' });
  });

  it('says which line has a problem', () => {
    const columns = guessColumns(['Name', 'Email']);
    const rows = [
      ['', 'nobody@example.com'],
      ['Ada', 'not an email'],
    ];
    expect(readCustomers(rows, columns, 'customer').problems).toEqual([
      { line: 2, reason: 'Please write a name.' },
      { line: 3, reason: 'This email address is not right.' },
    ]);
  });
});
