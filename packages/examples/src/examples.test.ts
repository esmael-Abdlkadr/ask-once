import { describe, expect, it } from 'vitest';
import { exampleCompanies, type ExampleQuestion } from './index.js';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function minutesOf(moment: string): number {
  const [, day = '', hour, minute] = /^(\w{3}) (\d\d):(\d\d)$/.exec(moment) ?? [];
  expect(days).toContain(day);
  return days.indexOf(day) * 1_440 + Number(hour) * 60 + Number(minute);
}

function waitOf({ askedAt, answeredAt }: ExampleQuestion): number {
  return minutesOf(answeredAt) - minutesOf(askedAt);
}

describe.each(exampleCompanies)('$name', ({ customers, sales, topics, weeks, workers }) => {
  it('only speaks about people and topics that exist', () => {
    for (const { customer, askedBy, topic } of weeks.flat()) {
      expect(customers.map(({ key }) => key)).toContain(customer);
      expect(workers.map(({ key }) => key)).toContain(askedBy);
      if (topic) {
        expect(topics.map(({ key }) => key)).toContain(topic);
      }
    }
  });

  it('answers every question after it was asked', () => {
    for (const question of weeks.flat()) {
      expect(waitOf(question)).toBeGreaterThan(0);
    }
  });

  it('sells only to people that exist', () => {
    const people = [...customers, ...sales.leads].map(({ key }) => key);
    const team = ['owner', ...workers.map(({ key }) => key)];
    for (const { customer, assignedTo } of [...sales.deals, ...sales.tasks]) {
      expect(team).toContain(assignedTo);
      expect(customer === null || people.includes(customer)).toBe(true);
    }
    for (const { customer, writtenBy } of sales.notes) {
      expect(people).toContain(customer);
      expect(team).toContain(writtenBy);
    }
    expect(new Set(people).size).toBe(people.length);
  });

  it('has an older week for the test', () => {
    expect(weeks).toHaveLength(2);
  });
});

describe('the week from the design', () => {
  const [lastWeek = []] = exampleCompanies[0]?.weeks ?? [];

  it('has 23 questions, 9 customers and 41 hours', () => {
    expect(lastWeek).toHaveLength(23);
    expect(new Set(lastWeek.map(({ customer }) => customer)).size).toBe(9);
    expect(lastWeek.reduce((sum, question) => sum + waitOf(question), 0)).toBe(41 * 60);
  });

  it.each([
    ['maria', 980],
    ['daniel', 370],
    ['lena', 300],
    ['tom', 210],
    ['ruth', 210],
    ['aisha', 120],
    ['ivan', 120],
    ['peter', 90],
    ['hugo', 60],
  ])('%s waited %i minutes', (name, minutes) => {
    const waits = lastWeek.filter(({ customer }) => customer === name).map(waitOf);
    expect(waits.reduce((sum, wait) => sum + wait, 0)).toBe(minutes);
  });
});
