import { moneyText, stageText, type CustomerPage } from '@ask-once/contract';
import { useState } from 'react';
import { useDeals } from '../api/deals';
import { useTasks } from '../api/tasks';
import { DealForm, type OpenDeal } from '../deals/deal-form';
import { TaskList } from '../tasks/task-list';
import { TaskForm } from '../tasks/task-form';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import styles from './customer-sales.module.css';

export function CustomerDeals({ customer: { id } }: { customer: CustomerPage }) {
  const deals = useDeals().filter(({ customerId }) => customerId === id);
  const [open, setOpen] = useState<OpenDeal | null>(null);
  return (
    <section>
      <Heading
        title="Deals"
        action="Add a deal"
        onAct={() => {
          setOpen({ customerId: id });
        }}
      />
      {deals.length === 0 && <p className={styles.nothing}>No deal yet.</p>}
      <ul className={styles.deals}>
        {deals.map((deal) => (
          <li key={deal.id}>
            <button
              type="button"
              onClick={() => {
                setOpen(deal);
              }}
            >
              <span>{deal.title}</span>
              <span className={styles.stage} data-stage={deal.stage}>
                {stageText(deal.stage)}
              </span>
              <strong>{moneyText(deal.price)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <DealForm
          deal={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </section>
  );
}

export function CustomerTasks({ customer: { id } }: { customer: CustomerPage }) {
  const tasks = useTasks().filter(({ customerId }) => customerId === id);
  const [isOpen, setIsOpen] = useState(false);
  const close = () => {
    setIsOpen(false);
  };
  return (
    <section>
      <Heading
        title="Tasks"
        action="Add a task"
        onAct={() => {
          setIsOpen(true);
        }}
      />
      {tasks.length === 0 ? (
        <p className={styles.nothing}>Nothing to do.</p>
      ) : (
        <TaskList tasks={tasks} hasCustomer={false} />
      )}
      {isOpen && (
        <Dialog title="Add a task" onClose={close}>
          <TaskForm customerId={id} onSaved={close} />
        </Dialog>
      )}
    </section>
  );
}

function Heading({ title, action, onAct }: { title: string; action: string; onAct: () => void }) {
  return (
    <div className={styles.heading}>
      <h2>{title}</h2>
      <Button look="quiet" onClick={onAct}>
        {action}
      </Button>
    </div>
  );
}
