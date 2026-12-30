export type ExampleLead = { key: string; name: string; about: string; daysAgo: number };

export type ExampleDeal = {
  customer: string;
  title: string;
  amount: number;
  stage: 'new' | 'talking' | 'offer' | 'won' | 'lost';
  assignedTo: string;
  startedDaysAgo: number;
  movedDaysAgo: number;
  lostBecause?: string;
};

export type ExampleTask = {
  words: string;
  customer: string | null;
  assignedTo: string;
  inDays: number;
  at: string;
  isDone?: boolean;
};

export type ExampleNote = {
  customer: string;
  writtenBy: string;
  daysAgo: number;
  at: string;
  words: string;
};

export type ExampleSales = {
  leads: readonly ExampleLead[];
  deals: readonly ExampleDeal[];
  tasks: readonly ExampleTask[];
  notes: readonly ExampleNote[];
};

export function deal(
  customer: string,
  title: string,
  amount: number,
  stage: ExampleDeal['stage'],
  assignedTo: string,
  [startedDaysAgo, movedDaysAgo]: readonly [started: number, moved: number],
): ExampleDeal {
  return { customer, title, amount, stage, assignedTo, startedDaysAgo, movedDaysAgo };
}

export function task(
  assignedTo: string,
  words: string,
  customer: string | null,
  inDays: number,
  at: string,
): ExampleTask {
  return { assignedTo, words, customer, inDays, at };
}
