import {
  amountText,
  joinNames,
  limitText,
  namesOf,
  timesText,
  type Company,
  type Rule,
} from '@ask-once/contract';
import type { OwnerReason, RepeatedTopic } from '@ask-once/engine';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../ui/button';
import styles from './panels.module.css';
import type { WeekQuestion } from './ribbons';

type RepeatedPanelProps = {
  company: Company;
  repeated: readonly RepeatedTopic[];
  timesSoFar: ReadonlyMap<string, number>;
  topicId: string | null;
  onChoose: (topicId: string) => void;
};

export function RepeatedPanel({
  company,
  repeated,
  timesSoFar,
  topicId,
  onChoose,
}: RepeatedPanelProps) {
  const navigate = useNavigate();
  const total = repeated.reduce((sum, { times }) => sum + times, 0);
  return (
    <aside className={styles.panel}>
      <h2>
        {repeated.length === 0
          ? 'No question came twice.'
          : `You answered the same ${repeated.length === 1 ? 'question' : `${repeated.length} questions`} ${total} times.`}
      </h2>
      <ul className={styles.topics}>
        {repeated.map(({ topicId: id }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={id === topicId}
              data-goal={id === topicId ? '' : undefined}
              onClick={() => {
                onChoose(id);
              }}
            >
              {questionOf(company, id)}
              <span>{timesText(timesSoFar.get(id) ?? 0)}</span>
            </button>
          </li>
        ))}
      </ul>
      {topicId && (
        <Button
          onClick={() => {
            void navigate(`/questions/${topicId}`);
          }}
        >
          Answer once
        </Button>
      )}
      {company.rules.length > 0 && (
        <Link className={styles.more} to="/weeks/1?rules=on&play=1">
          Play it with your rules <ArrowRight size={17} aria-hidden="true" />
        </Link>
      )}
    </aside>
  );
}

export function SameWeekPanel({
  company,
  repeated,
}: {
  company: Company;
  repeated: readonly RepeatedTopic[];
}) {
  const navigate = useNavigate();
  const open = repeated.filter(
    ({ topicId }) => !company.rules.some((rule) => rule.topicId === topicId),
  );
  return (
    <aside className={styles.panel}>
      <h2>{company.rules.length === 1 ? 'Is the rule' : 'Are the rules'} really good?</h2>
      <p>
        {company.rules.length === 1 ? 'It was' : 'They were'} made from this week, so this week is
        an easy test.
      </p>
      <Button
        onClick={() => {
          void navigate('/weeks/2?rules=on&play=1');
        }}
      >
        Play an older week
      </Button>
      {open.length > 0 && (
        <div className={styles.next}>
          <h3>Still the same questions</h3>
          <ul className={styles.topics}>
            {open.map(({ topicId, times }) => (
              <li key={topicId}>
                <Link to={`/questions/${topicId}`}>
                  {questionOf(company, topicId)}
                  <span>{timesText(times)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link className={styles.more} to="/weeks/1">
        Play it without your rules <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </aside>
  );
}

export function OlderWeekPanel({
  company,
  rules,
  replayed,
}: {
  company: Company;
  rules: readonly Rule[];
  replayed: readonly WeekQuestion[];
}) {
  return (
    <aside className={styles.panel}>
      {rules.map((rule) => (
        <RuleTest
          key={rule.id}
          company={company}
          rule={rule}
          asked={replayed.filter(({ question }) => question.topicId === rule.topicId)}
        />
      ))}
      <Link className={styles.more} to="/weeks/1?rules=on">
        Back to last week <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </aside>
  );
}

function RuleTest({
  company,
  rule,
  asked,
}: {
  company: Company;
  rule: Rule;
  asked: readonly WeekQuestion[];
}) {
  const answered = asked.filter(({ outcome }) => outcome.kind === 'answered').length;
  const others = asked.filter(({ outcome }) => outcome.kind !== 'answered');
  return (
    <section className={styles.test}>
      <h3>{questionOf(company, rule.topicId)}</h3>
      {asked.length === 0 ? (
        <p>Nobody asked this in that week, so we cannot test it here.</p>
      ) : (
        <p className={styles.score}>
          <strong>
            {answered} of {asked.length}
          </strong>{' '}
          answered at once.
        </p>
      )}
      <ul>
        {others.map(({ question, outcome }) => (
          <li key={question.id}>
            <strong>{company.customers.find(({ id }) => id === question.customerId)?.name}</strong>
            <span data-to={outcome.kind}>
              {outcome.kind === 'asksOwner' && whyOwner(outcome.reason, rule, question.amount)}
              {outcome.kind === 'asksPerson' &&
                `goes to ${joinNames(namesOf(outcome.memberIds, company.members))}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function whyOwner(reason: OwnerReason, { limit }: Rule, amount: number | null): string {
  switch (reason) {
    case 'outsideLimit':
      return limit && amount !== null
        ? `${amountText(limit.unit, amount)}, your limit is ${limitText(limit).toLowerCase()}`
        : 'outside your limit';
    case 'amountUnclear':
      return 'said no number, so it asks you';
    case 'ruleEnded':
      return 'the rule had ended';
    case 'rulesDisagree':
      return 'two rules do not agree';
    case 'noRule':
      return 'no rule for this customer';
  }
}

function questionOf({ topics }: Company, topicId: string): string {
  return topics.find(({ id }) => id === topicId)?.question ?? '';
}
