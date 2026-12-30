import { groupOf, type DueGroup } from '@ask-once/contract';
import { useState } from 'react';
import { useCompany } from '../api/queries';
import { useTasks } from '../api/tasks';
import { AddButton } from '../ui/add-button';
import { Button } from '../ui/button';
import { Choices } from '../ui/choices';
import { Dialog } from '../ui/dialog';
import { PageTitle } from '../ui/page-title';
import { useNow } from '../ui/use-now';
import { TaskForm } from './task-form';
import { TaskList } from './task-list';
import styles from './tasks-page.module.css';

const groups: { key: DueGroup; name: string }[] = [
  { key: 'late', name: 'Late' },
  { key: 'today', name: 'Today' },
  { key: 'next', name: 'Next' },
  { key: 'done', name: 'Done' },
];

const everyone = 'everyone';

export function TasksPage() {
  const { members, me, timeZone } = useCompany();
  const tasks = useTasks();
  const now = useNow();
  const [person, setPerson] = useState(everyone);
  const [saved, setSaved] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const stopAdding = () => {
    setIsAdding(false);
  };
  const shown = tasks.filter(({ assignedTo }) => person === everyone || assignedTo === person);
  const grouped = groups.map((group) => ({
    ...group,
    tasks: shown.filter((task) => groupOf(task, now, timeZone) === group.key),
  }));
  const countOf = (key: DueGroup) => grouped.find((group) => group.key === key)?.tasks.length ?? 0;

  return (
    <div className={styles.page}>
      <PageTitle title="Tasks">
        {countOf('late') === 0 ? 'Nothing is late.' : `${countOf('late')} late.`}{' '}
        {countOf('today') === 0 ? 'Nothing more today.' : `${countOf('today')} more today.`}
      </PageTitle>
      <div className={styles.columns}>
        <div className={styles.left}>
          <Choices
            label="Whose tasks"
            value={person}
            choices={[
              { value: everyone, name: 'Everybody' },
              ...members
                .filter(({ hasLeft }) => !hasLeft)
                .map(({ id, name }) => ({ value: id, name: id === me.id ? 'You' : name })),
            ]}
            onChoose={setPerson}
          />
          {shown.length === 0 && <p className={styles.nothing}>Nothing to do.</p>}
          {grouped
            .filter((group) => group.tasks.length > 0)
            .map((group) => (
              <section key={group.key}>
                <h2>{group.name}</h2>
                <TaskList tasks={group.tasks} />
              </section>
            ))}
        </div>
        <section className={styles.add}>
          <h2>What must not be forgotten?</h2>
          <TaskForm
            key={saved}
            onSaved={() => {
              setSaved((times) => times + 1);
            }}
          />
          <BrowserReminders />
        </section>
      </div>
      <AddButton
        onlyOnPhone
        onClick={() => {
          setIsAdding(true);
        }}
      >
        Add a task
      </AddButton>
      {isAdding && (
        <Dialog title="Add a task" onClose={stopAdding}>
          <TaskForm onSaved={stopAdding} />
        </Dialog>
      )}
    </div>
  );
}

function BrowserReminders() {
  const [permission, setPermission] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );
  if (permission === 'granted') {
    return <p className={styles.hint}>We remind you when it is time, while this page is open.</p>;
  }
  return (
    <div className={styles.hint}>
      <p>We remind you here when it is time.</p>
      {permission === 'default' && (
        <Button
          look="quiet"
          onClick={() => {
            void Notification.requestPermission().then(setPermission);
          }}
        >
          Also remind me when I look at another page
        </Button>
      )}
    </div>
  );
}
