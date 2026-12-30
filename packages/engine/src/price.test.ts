import { describe, expect, it } from 'vitest';
import { priceAfter } from './price.js';

describe('the price after a discount', () => {
  it.each([
    [260, { unit: 'percent', value: 10 }, 234],
    [95, { unit: 'percent', value: 10 }, 85.5],
    [99, { unit: 'percent', value: 33 }, 66.33],
    [8_400, { unit: 'dollars', value: 300 }, 8_100],
    [100, { unit: 'dollars', value: 300 }, 0],
  ] as const)('%d with %o is %d', (amount, discount, price) => {
    expect(priceAfter(amount, discount)).toBe(price);
  });
});
