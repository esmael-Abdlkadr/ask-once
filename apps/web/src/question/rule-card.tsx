import {
  decidersText,
  limitText,
  type Company,
  type RuleAbout,
  type RuleDraft,
} from '@ask-once/contract';
import { useState, type ReactNode } from 'react';
import { useDates } from '../ui/dates';
import { Branches } from './branches';
import styles from './rule-card.module.css';

export type RuleChoice = Pick<RuleDraft, 'limit' | 'answer' | 'deciders' | 'validUntil'> & {
  customerId: string | null;
};

type RuleCardProps = {
  about: RuleAbout;
  choice: RuleChoice;
  company: Company;
  onChange?: (choice: RuleChoice) => void;
};

const dayMs = 86_400_000;

export function RuleCard({ about, choice, company, onChange }: RuleCardProps) {
  const { limit, answer, deciders, validUntil, customerId } = choice;
  const question =
    about.kind === 'topic'
      ? company.topics.find(({ id }) => id === about.topicId)?.question
      : about.question;
  return (
    <div className={styles.card}>
      <Branches />
      <dl>
        <Line name="What">{question}</Line>
        {limit && <Line name="Limit">{limitText(limit)}</Line>}
        {answer && <Line name="Your answer">“{answer}”</Line>}
        <Line name={answer ? 'Who may use it' : 'Who can say yes'}>
          {decidersText(deciders, company.members)}
        </Line>
        {limit && <Line name="Outside that">Ask me</Line>}
        <Line name="For">
          {onChange ? (
            <select
              value={customerId ?? ''}
              aria-label="For which customer"
              onChange={({ target }) => {
                onChange({ ...choice, customerId: target.value || null });
              }}
            >
              <option value="">Every customer</option>
              {company.customers.map(({ id, name }) => (
                <option key={id} value={id}>
                  Only {name}
                </option>
              ))}
            </select>
          ) : (
            (company.customers.find(({ id }) => id === customerId)?.name ?? 'Every customer')
          )}
        </Line>
        <Line name="Valid until">
          <LastDay choice={choice} validUntil={validUntil} onChange={onChange} />
        </Line>
      </dl>
    </div>
  );
}

function LastDay({
  choice,
  validUntil,
  onChange,
}: {
  choice: RuleChoice;
  validUntil: string;
  onChange: RuleCardProps['onChange'];
}) {
  const { fullDay } = useDates();
  const [tomorrow] = useState(() => new Date(Date.now() + dayMs).toISOString().slice(0, 10));
  if (!onChange) {
    return fullDay(validUntil);
  }
  return (
    <>
      <input
        type="date"
        aria-label="Last day of the rule"
        value={validUntil.slice(0, 10)}
        min={tomorrow}
        onChange={({ target }) => {
          if (target.value) {
            onChange({ ...choice, validUntil: `${target.value}T${validUntil.slice(11)}` });
          }
        }}
      />
      <small>our suggestion</small>
    </>
  );
}

function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={styles.line}>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}
