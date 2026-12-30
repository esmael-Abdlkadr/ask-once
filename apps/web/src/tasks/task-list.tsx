import { groupOf, type Task } from '@ask-once/contract';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCompany } from '../api/queries';
import { useFinishTask } from '../api/tasks';
import { useDates } from '../ui/dates';
import { Dialog } from '../ui/dialog';
import { useNow } from '../ui/use-now';
import { TaskForm } from './task-form';
import styles from './task-list.module.css';

type TaskListProps = { tasks: readonly Task[]; hasCustomer?: boolean };

export function TaskList({ tasks, hasCustomer = true }: TaskListProps) {
  const { members, customers, me, timeZone } = useCompany();
  const { weekday, day, clock } = useDates();
  const finish = useFinishTask();
  const now = useNow();
  const [open, setOpen] = useState<Task | null>(null);
  const close = () => {
    setOpen(null);
  };

  return (
    <>
      <ul className={styles.list}>
        {tasks.map((task) => {
          const { id, words, dueAt, assignedTo, customerId } = task;
          const group = groupOf(task, now, timeZone);
          const customer = customers.find((one) => one.id === customerId);
          const person = members.find((one) => one.id === assignedTo)?.name ?? '';
          const date = group === 'today' ? 'Today' : `${weekday(dueAt)} ${day(dueAt)}`;
          return (
            <li key={id} data-group={group}>
              <button
                type="button"
                role="checkbox"
                aria-checked={group === 'done'}
                aria-label={words}
                className={styles.check}
                onClick={() => {
                  finish.mutate({ id, isDone: group !== 'done' });
                }}
              >
                <Check size={16} strokeWidth={3} aria-hidden="true" />
              </button>
              <div className={styles.text}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(task);
                  }}
                >
                  {words}
                </button>
                <small>
                  <span className={styles.due}>
                    {date}, {clock(dueAt)}
                  </span>
                  <span>{assignedTo === me.id ? 'You' : person}</span>
                  {hasCustomer && customer && (
                    <Link to={`/customers/${customer.id}`}>{customer.name}</Link>
                  )}
                </small>
              </div>
            </li>
          );
        })}
      </ul>
      {open && (
        <Dialog title="Change the task" onClose={close}>
          <TaskForm task={open} onSaved={close} />
        </Dialog>
      )}
    </>
  );
}
