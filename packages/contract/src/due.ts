import type { Task } from './tasks.js';

export type DueGroup = 'late' | 'today' | 'next' | 'done';

export function groupOf({ dueAt, doneAt }: Task, now: number, timeZone: string): DueGroup {
  if (doneAt) {
    return 'done';
  }
  if (Date.parse(dueAt) < now) {
    return 'late';
  }
  return dayKey(Date.parse(dueAt), timeZone) === dayKey(now, timeZone) ? 'today' : 'next';
}

export function dueNow(tasks: readonly Task[], memberId: string, now: number, timeZone: string) {
  return tasks.filter(
    (task) =>
      task.assignedTo === memberId && ['late', 'today'].includes(groupOf(task, now, timeZone)),
  );
}

function dayKey(moment: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(moment);
}
