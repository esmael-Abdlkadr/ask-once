import { waitText, type CustomerPage as Customer } from '@ask-once/contract';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useCustomer } from '../api/customers';
import { useWaiting } from '../api/queries';
import { CustomerEmails } from '../emails/customer-emails';
import { BackLink } from '../ui/back-link';
import { Button } from '../ui/button';
import { useDates } from '../ui/dates';
import { Silk, seedOf } from '../ui/silk';
import { SilkStrip } from '../ui/silk-strip';
import { useElementSize } from '../ui/use-element-size';
import { CustomerContact } from './customer-contact';
import styles from './customer-page.module.css';
import { CustomerDeals, CustomerTasks } from './customer-sales';
import { NoteForm } from './note-form';

export function CustomerPage() {
  const { id } = useParams();
  return id ? <CustomerDetails id={id} /> : <Navigate to="/customers" replace />;
}

function CustomerDetails({ id }: { id: string }) {
  const customer = useCustomer(id);
  const navigate = useNavigate();
  const waits = useWaiting().some(({ customerId }) => customerId === id);
  return (
    <div className={styles.page}>
      <BackLink to="/customers">Back to customers</BackLink>
      <CustomerContact customer={customer} />
      {customer.kind === 'customer' && <Relationship customer={customer} />}
      <div className={styles.columns}>
        <div className={styles.left}>
          <CustomerDeals customer={customer} />
          <CustomerTasks customer={customer} />
          <section>
            <h2>What we agreed</h2>
            {customer.agreed.length === 0 && <p className={styles.nothing}>Nothing yet.</p>}
            <ul className={styles.agreed}>
              {customer.agreed.map(({ text, proof }, index) => (
                <li key={index}>
                  {text}
                  <small>From: {proof}</small>
                </li>
              ))}
            </ul>
          </section>
          <OpenPoints customer={customer} />
        </div>
        <section>
          <h2>What happened</h2>
          <CustomerEmails customer={customer} />
          <NoteForm customerId={id} />
          <Story story={customer.story} />
          {waits && (
            <Button
              onClick={() => {
                void navigate('/waiting');
              }}
            >
              Answer now
            </Button>
          )}
        </section>
      </div>
    </div>
  );
}

function Relationship({ customer: { id, since, waitedMs } }: { customer: Customer }) {
  const [box, { width }] = useElementSize<HTMLDivElement>();
  const { month } = useDates();
  const waitedWidth = waitedMs > 0 ? Math.min(width * 0.2, 90 + waitedMs / 400_000) : 0;
  const height = 78;
  return (
    <div ref={box} className={styles.relationship}>
      <svg width={width} height={height} overflow="visible" aria-hidden="true">
        {width > 0 &&
          [0, 1, 2].map((part) => {
            const partWidth = (width - waitedWidth) / 2.7;
            return (
              <Silk
                key={part}
                seed={seedOf(id) + part}
                x={part * partWidth * 0.85}
                y={height / 2}
                width={partWidth}
                height={height - part * 8}
                color="good"
                strength={0.5}
              />
            );
          })}
        {waitedWidth > 0 && (
          <Silk
            seed={seedOf(id) + 9}
            x={width - waitedWidth}
            y={height / 2}
            width={waitedWidth}
            height={height}
            color="wait"
          />
        )}
      </svg>
      <p>
        <span>{month(since)}</span>
        <span>
          {waitedMs > 0 ? `Waited ${waitText(waitedMs)} last week` : 'Did not wait last week'}
        </span>
      </p>
    </div>
  );
}

function OpenPoints({ customer: { open } }: { customer: Customer }) {
  const { dayAndClock } = useDates();
  const waitsFor = { owner: 'you', team: 'the team', customer: 'the customer' } as const;
  return (
    <section>
      <h2>Still open</h2>
      {open.length === 0 && <p className={styles.nothing}>Nothing is open.</p>}
      <ul className={styles.open}>
        {open.map(({ text, waitingFor, since }, index) => (
          <li key={index}>
            <div>
              {text}
              <small>
                Waits for {waitsFor[waitingFor]} since {dayAndClock(since)}
              </small>
            </div>
            <SilkStrip
              seed={index + 20}
              height={34}
              color={waitingFor === 'owner' ? 'wait' : 'calm'}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Story({ story }: { story: Customer['story'] }) {
  const { dayAndClock } = useDates();
  if (story.length === 0) {
    return <p className={styles.nothing}>Nothing happened yet.</p>;
  }
  return (
    <ol className={styles.story}>
      {story.map(({ at, who, words, isRule }, index) => (
        <li key={index} data-rule={isRule}>
          <small>{dayAndClock(at)}</small>
          <span>
            <strong>{who}:</strong> {words}
          </span>
        </li>
      ))}
    </ol>
  );
}
