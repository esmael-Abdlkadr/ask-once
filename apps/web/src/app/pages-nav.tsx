import {
  AudioLines,
  CircleCheck,
  CircleDollarSign,
  Ellipsis,
  ListChecks,
  QrCode,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import styles from './pages-nav.module.css';

type Page = { to: string; name: string; alsoFor: readonly string[]; icon: LucideIcon };

const mainPages: readonly Page[] = [
  { to: '/weeks/1', name: 'Last week', alsoFor: ['/weeks', '/questions'], icon: AudioLines },
  { to: '/customers', name: 'Customers', alsoFor: ['/customers'], icon: UsersRound },
  { to: '/deals', name: 'Deals', alsoFor: ['/deals'], icon: CircleDollarSign },
  { to: '/tasks', name: 'Tasks', alsoFor: ['/tasks'], icon: CircleCheck },
];

const morePages: readonly Page[] = [
  { to: '/rules', name: 'Rules', alsoFor: ['/rules'], icon: ListChecks },
  { to: '/team', name: 'Team', alsoFor: ['/team'], icon: QrCode },
];

export function PagesNav({ toDo }: { toDo: number }) {
  const { pathname } = useLocation();
  const more = useRef<HTMLDivElement>(null);
  const isHere = ({ alsoFor }: Page) => alsoFor.some((start) => pathname.startsWith(start));
  return (
    <>
      <nav className={styles.nav} aria-label="Pages">
        {mainPages.map((page) => (
          <PageLink key={page.to} page={page} isHere={isHere(page)}>
            {page.to === '/tasks' && toDo > 0 && <span className={styles.count}>{toDo}</span>}
          </PageLink>
        ))}
        {morePages.map((page) => (
          <PageLink key={page.to} page={page} isHere={isHere(page)} isMore />
        ))}
        <button
          type="button"
          className={styles.more}
          popoverTarget="more-pages"
          data-here={morePages.some(isHere)}
        >
          <Ellipsis size={24} strokeWidth={1.9} aria-hidden="true" />
          More
        </button>
      </nav>
      <div ref={more} id="more-pages" popover="auto" className={styles.sheet}>
        {morePages.map(({ to, name, icon: Icon }) => (
          <Link key={to} to={to} onClick={() => more.current?.hidePopover()}>
            <Icon size={24} strokeWidth={1.9} aria-hidden="true" />
            {name}
          </Link>
        ))}
      </div>
    </>
  );
}

type PageLinkProps = {
  page: Page;
  isHere: boolean;
  isMore?: boolean;
  children?: ReactNode;
};

function PageLink({ page, isHere, isMore = false, children }: PageLinkProps) {
  const { to, name, icon: Icon } = page;
  return (
    <Link to={to} aria-current={isHere ? 'page' : undefined} data-more={isMore}>
      <Icon size={24} strokeWidth={isHere ? 2.2 : 1.9} aria-hidden="true" />
      {name}
      {children}
    </Link>
  );
}
