import { dueNow } from '@ask-once/contract';
import { Suspense } from 'react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { useCompany, useWaiting } from '../api/queries';
import { useTasks } from '../api/tasks';
import { Reminder } from '../tasks/reminder';
import { SilkLoader } from '../ui/silk-loader';
import { useNow } from '../ui/use-now';
import { CompanyMenu } from './company-menu';
import styles from './layout.module.css';
import { PagesNav } from './pages-nav';

export function Layout() {
  return (
    <Suspense fallback={<SilkLoader />}>
      <Header />
      <main className={styles.main}>
        <Suspense fallback={<SilkLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Reminder />
      <ScrollRestoration />
    </Suspense>
  );
}

function Header() {
  const { isExample, name, me, timeZone } = useCompany();
  const now = useNow();
  const toDo = dueNow(useTasks(), me.id, now, timeZone).length;
  const waiting = useWaiting().length;
  return (
    <header className={styles.header}>
      <Link to="/weeks/1" className={styles.logo}>
        Ask Once
      </Link>
      <PagesNav toDo={toDo} />
      <div className={styles.side}>
        {waiting > 0 && (
          <Link to="/waiting" className={styles.waiting}>
            <span aria-hidden="true" />
            {waiting === 1 ? '1 question waits for you' : `${waiting} questions wait for you`}
          </Link>
        )}
        <CompanyMenu current={name} isExample={isExample} />
      </div>
    </header>
  );
}
