import { dueNow } from '@ask-once/contract';
import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useCompany, useWaiting } from '../api/queries';
import { useTasks } from '../api/tasks';
import { Reminder } from '../tasks/reminder';
import { SilkLoader } from '../ui/silk-loader';
import { useNow } from '../ui/use-now';
import { CompanyMenu } from './company-menu';
import styles from './layout.module.css';

const pages = [
  { to: '/weeks/1', name: 'Last week', alsoFor: ['/weeks', '/questions'] },
  { to: '/customers', name: 'Customers', alsoFor: ['/customers'] },
  { to: '/deals', name: 'Deals', alsoFor: ['/deals'] },
  { to: '/tasks', name: 'Tasks', alsoFor: ['/tasks'] },
  { to: '/rules', name: 'Rules', alsoFor: ['/rules'] },
  { to: '/team', name: 'Team', alsoFor: ['/team'] },
];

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
    </Suspense>
  );
}

function Header() {
  const { pathname } = useLocation();
  const { isExample, name, me, timeZone } = useCompany();
  const now = useNow();
  const toDo = dueNow(useTasks(), me.id, now, timeZone).length;
  const waiting = useWaiting().length;
  return (
    <header className={styles.header}>
      <Link to="/weeks/1" className={styles.logo}>
        Ask Once
      </Link>
      <nav className={styles.nav} aria-label="Pages">
        {pages.map(({ to, name: page, alsoFor }) => {
          const isHere = alsoFor.some((start) => pathname.startsWith(start));
          return (
            <Link key={to} to={to} aria-current={isHere ? 'page' : undefined}>
              {page}
              {to === '/tasks' && toDo > 0 && <span>{toDo}</span>}
            </Link>
          );
        })}
      </nav>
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
