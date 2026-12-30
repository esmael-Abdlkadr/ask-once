import type { Discount, Measure } from '@ask-once/contract';

type PriceTopic = { measure: Measure | null; keywords: readonly string[] };

export function discountIn(topic: PriceTopic | null, amount: number | null): Discount | null {
  const unit = topic?.measure?.unit;
  if (!topic?.keywords.includes('discount') || amount === null || !unit || unit === 'hours') {
    return null;
  }
  return { unit, value: amount };
}
