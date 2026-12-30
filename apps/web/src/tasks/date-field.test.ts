import { describe, expect, it } from 'vitest';
import { fieldValue } from './date-field';

describe('the value of the date field', () => {
  it('comes back as the same moment', () => {
    const moment = Date.parse('2026-12-30T10:00:00Z');
    expect(new Date(fieldValue(moment)).getTime()).toBe(moment);
  });
});
