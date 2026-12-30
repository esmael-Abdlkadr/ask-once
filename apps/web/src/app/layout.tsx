import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useCompany, useWaiting } from '../api/queries';
import { SilkLoader } from '../ui/silk-loader';
import { CompanyMenu } from './company-menu';
import styles from './layout.module.css';

const pages = [
  { to: '/weeks/1', name: 'Last week', alsoFor: ['/weeks', '/questions'] },
  { to: '/customers', name: 'Customers', alsoFor: ['/customers'] },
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
    </Suspense>
  );
}

function Header() {
  const { pathname } = useLocation();
  const { name } = useCompany();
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
        <CompanyMenu current={name} />
      </div>
    </header>
  );
}
