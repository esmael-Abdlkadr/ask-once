import { describe, expect, it } from 'vitest';
import { groupOf } from './due';
import type { Task } from './tasks';

const timeZone = 'Africa/Addis_Ababa';
const now = Date.parse('2026-12-30T10:00:00Z');

function due(dueAt: string, doneAt: string | null = null): Task {
  return { id: '1', words: 'Call', assignedTo: '2', customerId: null, dueAt, doneAt };
}

describe('the group of a task', () => {
  it.each([
    ['2026-12-30T09:59:00Z', 'late'],
    ['2026-12-30T20:59:00Z', 'today'],
    ['2026-12-30T21:01:00Z', 'next'],
  ])('%s is %s in Addis Ababa', (dueAt, group) => {
    expect(groupOf(due(dueAt), now, timeZone)).toBe(group);
  });

  it('is done when it is finished', () => {
    expect(groupOf(due('2026-12-01T09:00:00Z', '2026-12-02T09:00:00Z'), now, timeZone)).toBe(
      'done',
    );
  });
});
