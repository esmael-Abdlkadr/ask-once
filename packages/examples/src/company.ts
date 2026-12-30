import type { ExampleSales } from './sales.js';

export type ExampleMeasure = {
  unit: 'percent' | 'dollars' | 'hours';
  bound: 'atMost' | 'atLeast';
};

export type ExampleTopic = {
  key: string;
  question: string;
  measure: ExampleMeasure | null;
  keywords: readonly string[];
  sayThis: string;
};

export type ExampleCustomer = {
  key: string;
  name: string;
  about: string;
  monthsWithUs: number;
  agreed: readonly { text: string; proof: string }[];
  open: readonly { text: string; waitingFor: 'owner' | 'customer'; since: string }[];
};

export type ExampleWorker = { key: string; name: string; title: string };

export type ExampleQuestion = {
  customer: string;
  askedBy: string;
  topic: string | null;
  amount: number | null;
  askedAt: string;
  answeredAt: string;
  words: string;
  answer: string;
};

export type ExampleCompany = {
  key: string;
  name: string;
  trade: string;
  owner: { name: string; title: string };
  workers: readonly ExampleWorker[];
  topics: readonly ExampleTopic[];
  customers: readonly ExampleCustomer[];
  sales: ExampleSales;
  weeks: readonly (readonly ExampleQuestion[])[];
};

export function past(
  customer: string,
  askedBy: string,
  about: string | null | readonly [topic: string, amount: number],
  askedAt: string,
  answeredAt: string,
  words: string,
  answer: string,
): ExampleQuestion {
  const [topic, amount] = typeof about === 'string' || about === null ? [about, null] : about;
  return { customer, askedBy, topic, amount, askedAt, answeredAt, words, answer };
}
