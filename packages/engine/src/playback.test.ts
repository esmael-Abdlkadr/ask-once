import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { placeOf, progressAt, timeAt } from './playback.js';

const span = { startsAt: 0, days: 5 };
const dayMs = 86_400_000;

describe('playback', () => {
  it('starts and ends with the week', () => {
    expect(timeAt(span, 0)).toBe(0);
    expect(timeAt(span, 1)).toBe(5 * dayMs);
    expect(placeOf(span, 2.5 * dayMs)).toBe(0.5);
  });

  it('never goes back in time', async () => {
    const progress = fc.double({ min: 0, max: 1, noNaN: true });
    await fc.assert(
      fc.property(progress, progress, (a, b) => {
        const [first, second] = [Math.min(a, b), Math.max(a, b)];
        expect(timeAt(span, first)).toBeLessThanOrEqual(timeAt(span, second));
      }),
    );
  });

  it('finds the place in the player for a time', async () => {
    await fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (progress) => {
        expect(progressAt(span, timeAt(span, progress))).toBeCloseTo(progress, 6);
      }),
    );
  });

  it('plays the night faster than the day', () => {
    const night = timeAt(span, 0.02) - timeAt(span, 0);
    const day = timeAt(span, 0.12) - timeAt(span, 0.1);
    expect(night).toBeGreaterThan(day);
  });
});
