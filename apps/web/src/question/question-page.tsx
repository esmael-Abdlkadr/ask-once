import {
  engineQuestion,
  engineRule,
  hoursText,
  joinNames,
  namesOf,
  timesText,
  waitText,
  type Company,
  type ReplayQuestion,
  type Rule,
} from '@ask-once/contract';
import { decide, waitOf, type Outcome } from '@ask-once/engine';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useCompany, useTurnOffRule, useWeeks } from '../api/queries';
import { BackLink } from '../ui/back-link';
import { Button } from '../ui/button';
import { useDates } from '../ui/dates';
import { Initial } from '../ui/initial';
import { PageTitle } from '../ui/page-title';
import { seedOf, silkHeight, Silk } from '../ui/silk';
import styles from './question-page.module.css';
import { RuleCard, type RuleChoice } from './rule-card';
import { RuleMaker, type Draft } from './rule-maker';

export function QuestionPage() {
  const { topicId } = useParams();
  const company = useCompany();
  const topic = company.topics.find(({ id }) => id === topicId);
  if (!topic) {
    return <Navigate to="/weeks/1" replace />;
  }
  return <Question key={topic.id} company={company} topic={topic} />;
}

type QuestionProps = { company: Company; topic: Company['topics'][number] };

function Question({ company, topic }: QuestionProps) {
  const navigate = useNavigate();
  const [lastWeek] = useWeeks();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  const asked = useMemo(
    () =>
      (lastWeek?.questions ?? [])
        .filter((question) => question.topicId === topic.id)
        .map(engineQuestion),
    [lastWeek, topic.id],
  );
  const active = company.rules.filter((rule) => rule.topicId === topic.id);
  const tried = draft?.unclear === null ? draft.choice : null;
  const rules = tried
    ? [engineRule({ id: 'draft', topicId: topic.id, ...tried })]
    : isChanging
      ? []
      : active.map(engineRule);
  const outcomes = asked.map((question) => decide(question, rules));
  const wait = asked.reduce((sum, question) => sum + waitOf(question), 0);
  const about = { kind: 'topic', topicId: topic.id } as const;

  return (
    <div className={styles.columns}>
      <div className={styles.past}>
        <BackLink to="/weeks/1">Back to last week</BackLink>
        <PageTitle title={topic.question}>
          {asked.length > 0
            ? `${timesText(asked.length)} last week. ${hoursText(wait)} until your replies.`
            : 'Nobody asked this last week.'}
        </PageTitle>
        <ul className={styles.asked}>
          {asked.map((question, index) => (
            <AskedRow
              key={question.id}
              company={company}
              question={question}
              outcome={rules.length > 0 ? (outcomes[index] ?? null) : null}
            />
          ))}
        </ul>
      </div>
      {active.length > 0 && !isChanging ? (
        <ActiveRules
          about={about}
          company={company}
          rules={active}
          onChange={() => {
            setIsChanging(true);
          }}
        />
      ) : (
        <RuleMaker
          about={about}
          company={company}
          draft={draft}
          example={topic.sayThis ?? 'Yes, up to 100 dollars. Above that, ask me.'}
          onDraft={setDraft}
          onTurnedOn={() => {
            void navigate('/weeks/1?rules=on&play=1');
          }}
        >
          <Preview outcomes={outcomes} />
        </RuleMaker>
      )}
    </div>
  );
}

function AskedRow({
  company,
  question,
  outcome,
}: {
  company: Company;
  question: ReplayQuestion;
  outcome: Outcome | null;
}) {
  const { moment } = useDates();
  const customer = company.customers.find(({ id }) => id === question.customerId)?.name ?? '';
  const worker = company.members.find(({ id }) => id === question.askedBy)?.name ?? '';
  const wait = waitOf(question);
  const height = silkHeight(wait);
  const width = 96 + height * 1.6;
  return (
    <li className={styles.row}>
      <Initial name={customer} />
      <div className={styles.words}>
        <span>
          {customer}, {moment(question.askedAt)}
        </span>
        <strong>{question.words}</strong>
        <small>
          {worker} asked you. You, {moment(question.answeredAt)}: {question.answer}
        </small>
      </div>
      <svg width={250} height={64} overflow="visible" className={styles.wave} aria-hidden="true">
        <Silk
          seed={seedOf(question.id)}
          width={width}
          height={height}
          x={(250 - width) / 2}
          y={32}
          color={outcome && outcome.kind !== 'asksOwner' ? 'turning' : 'wait'}
        />
      </svg>
      <div className={styles.wait}>
        {waitText(wait)}
        {outcome && (
          <span data-kind={outcome.kind}>
            {outcome.kind === 'answered' && 'Covered'}
            {outcome.kind === 'asksOwner' && 'Still needs you'}
            {outcome.kind === 'asksPerson' &&
              `Goes to ${joinNames(namesOf(outcome.memberIds, company.members))}`}
          </span>
        )}
      </div>
    </li>
  );
}

function Preview({ outcomes }: { outcomes: readonly Outcome[] }) {
  if (outcomes.length === 0) {
    return null;
  }
  const answered = outcomes.filter(({ kind }) => kind === 'answered').length;
  return (
    <p className={styles.preview}>
      With this rule,{' '}
      <strong>
        {answered} of {outcomes.length}
      </strong>{' '}
      would have been answered at once last week.
    </p>
  );
}

function ActiveRules({
  about,
  company,
  rules,
  onChange,
}: {
  about: { kind: 'topic'; topicId: string };
  company: Company;
  rules: readonly Rule[];
  onChange: () => void;
}) {
  const turnOff = useTurnOffRule();
  return (
    <div className={styles.active}>
      {rules.map((rule) => (
        <div key={rule.id}>
          <p className={styles.said}>{rule.spoken}</p>
          <RuleCard about={about} choice={rule satisfies RuleChoice} company={company} />
          <Button
            look="quiet"
            disabled={turnOff.isPending}
            onClick={() => {
              turnOff.mutate(rule.id);
            }}
          >
            Turn it off
          </Button>
        </div>
      ))}
      <Button onClick={onChange}>Say a new rule</Button>
    </div>
  );
}
