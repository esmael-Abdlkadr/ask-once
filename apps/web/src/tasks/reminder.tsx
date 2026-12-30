import type { Task } from '@ask-once/contract';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCompany } from '../api/queries';
import { useFinishTask, useSaveTask, useTasks } from '../api/tasks';
import { useNow } from '../ui/use-now';
import styles from './reminder.module.css';

const everyMs = 5_000;
const laterMs = 60 * 60 * 1000;

export function Reminder() {
  const { me } = useCompany();
  const tasks = useTasks();
  const now = useNow(everyMs);
  const [openedAt] = useState(now);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const due = tasks.find(
    ({ id, assignedTo, dueAt, doneAt }) =>
      assignedTo === me.id &&
      doneAt === null &&
      Date.parse(dueAt) > openedAt &&
      Date.parse(dueAt) <= now &&
      !closed.has(`${id} ${dueAt}`),
  );
  if (!due) {
    return null;
  }
  return (
    <Reminded
      key={`${due.id} ${due.dueAt}`}
      task={due}
      now={now}
      onClose={() => {
        setClosed((current) => new Set([...current, `${due.id} ${due.dueAt}`]));
      }}
    />
  );
}

type RemindedProps = { task: Task; now: number; onClose: () => void };

function Reminded({ task, now, onClose }: RemindedProps) {
  const finish = useFinishTask();
  const save = useSaveTask();
  const { id, words, assignedTo, customerId } = task;

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }
    const notification = new Notification(words, { body: 'Ask Once', tag: id });
    return () => {
      notification.close();
    };
  }, [id, words]);

  return (
    <div className={styles.reminder} role="alert">
      <p>
        <small>It is time</small>
        <strong>{words}</strong>
      </p>
      <button
        type="button"
        onClick={() => {
          finish.mutate({ id, isDone: true });
          onClose();
        }}
      >
        Done
      </button>
      <button
        type="button"
        className={styles.later}
        onClick={() => {
          const dueAt = new Date(now + laterMs).toISOString();
          save.mutate({ id, details: { words, assignedTo, customerId, dueAt } });
          onClose();
        }}
      >
        In 1 hour
      </button>
      <button type="button" className={styles.later} aria-label="Close" onClick={onClose}>
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
