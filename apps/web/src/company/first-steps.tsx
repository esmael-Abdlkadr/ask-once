import type { Company } from '@ask-once/contract';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';
import { PageTitle } from '../ui/page-title';
import { SilkStrip } from '../ui/silk-strip';
import styles from './first-steps.module.css';

export function FirstSteps({ company }: { company: Company }) {
  const { customers, members, mailbox, rules } = company;
  const steps = [
    { to: '/customers', name: 'Add your customers', isDone: customers.length > 0 },
    { to: '/team', name: 'Add your team', isDone: members.length > 1 },
    { to: '/company', name: 'Connect your Gmail', isDone: mailbox?.works ?? false },
    { to: '/rules', name: 'Answer your first question once', isDone: rules.length > 0 },
  ];
  return (
    <div className={styles.steps}>
      <PageTitle title="Your week starts here.">
        When your team asks you something, the week shows up here like a video. No question was
        answered last week.
      </PageTitle>
      <SilkStrip seed={8} height={80} color="turning" />
      <ol>
        {steps.map(({ to, name, isDone }) => (
          <li key={to}>
            <Link to={to}>
              <span className={styles.mark} data-done={isDone}>
                {isDone && <Check size={16} strokeWidth={3} aria-label="Done" />}
              </span>
              {name}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
