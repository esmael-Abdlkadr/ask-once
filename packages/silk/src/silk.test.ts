import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { silkPaths } from './index.js';

describe('silkPaths', () => {
  it('draws the same wave for the same seed', () => {
    const shape = { seed: 7, width: 200, height: 40, lines: 12 };
    expect(silkPaths(shape)).toEqual(silkPaths(shape));
    expect(silkPaths(shape)).toHaveLength(12);
    expect(silkPaths(shape)).not.toEqual(silkPaths({ ...shape, seed: 8 }));
  });

  it('stays inside its box', async () => {
    await fc.assert(
      fc.property(fc.nat(5_000), (seed) => {
        const numbers = silkPaths({ seed, width: 100, height: 40, lines: 9 })
          .flatMap((path) => path.match(/-?[\d.]+ -?[\d.]+/g) ?? [])
          .map((pair) => Number(pair.split(' ')[1]));
        expect(Math.min(...numbers)).toBeGreaterThanOrEqual(-0.1);
        expect(Math.max(...numbers)).toBeLessThanOrEqual(40.1);
      }),
    );
  });
});
