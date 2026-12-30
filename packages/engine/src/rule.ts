export type Unit = 'percent' | 'dollars' | 'hours';

export type Limit = {
  unit: Unit;
  bound: 'atMost' | 'atLeast';
  value: number;
};

export type Deciders = { kind: 'team' } | { kind: 'people'; memberIds: readonly string[] };

export type Rule = {
  id: string;
  topicId: string;
  customerId: string | null;
  limit: Limit | null;
  answer: string | null;
  deciders: Deciders;
  validUntil: number;
};

export function fits({ bound, value }: Limit, amount: number): boolean {
  switch (bound) {
    case 'atMost':
      return amount <= value;
    case 'atLeast':
      return amount >= value;
  }
}

export function mayDecide(deciders: Deciders, memberId: string): boolean {
  switch (deciders.kind) {
    case 'team':
      return true;
    case 'people':
      return deciders.memberIds.includes(memberId);
  }
}
