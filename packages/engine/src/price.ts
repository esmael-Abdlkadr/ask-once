export type Discount = { unit: 'percent' | 'dollars'; value: number };

export function priceAfter(amount: number, { unit, value }: Discount): number {
  const off = unit === 'percent' ? (amount * value) / 100 : value;
  return Math.round(Math.max(0, amount - off) * 100) / 100;
}
