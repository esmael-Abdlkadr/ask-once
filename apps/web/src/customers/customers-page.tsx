import { waitText } from '@ask-once/contract';
import { Link } from 'react-router';
import { useCustomers } from '../api/queries';
import { useDates } from '../ui/dates';
import { Initial } from '../ui/initial';
import { PageTitle } from '../ui/page-title';
import { seedOf, silkHeight, Silk } from '../ui/silk';
import styles from './customers-page.module.css';

export function CustomersPage() {
  const customers = useCustomers();
  const { month } = useDates();
  const open = customers.reduce((sum, { openForOwner }) => sum + openForOwner, 0);
  return (
    <div className={styles.page}>
      <PageTitle title="Customers">
        {customers.length} customers. {open === 0 ? 'Nothing is' : `${open} things are`} open for
        you.
      </PageTitle>
      <ul className={styles.list}>
        {customers.map(({ id, name, about, since, waitedMs, openForOwner }) => {
          const height = silkHeight(waitedMs) * 0.72;
          return (
            <li key={id}>
              <Link to={`/customers/${id}`}>
                <Initial name={name} />
                <span className={styles.name}>
                  <strong>{name}</strong>
                  {about}
                </span>
                <span className={styles.since}>Since {month(since)}</span>
                <svg width={170} height={56} overflow="visible" aria-hidden="true">
                  {waitedMs > 0 && (
                    <Silk
                      seed={seedOf(id)}
                      width={60 + height * 1.5}
                      height={height}
                      y={28}
                      color="wait"
                    />
                  )}
                </svg>
                <span className={styles.waited}>
                  {waitedMs > 0 ? `Waited ${waitText(waitedMs)}` : 'Did not wait'}
                </span>
                <span className={styles.open}>{openForOwner > 0 && `${openForOwner} open`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
