import {
  engineQuestion,
  engineRule,
  engineSpan,
  hoursText,
  type Company,
  type Rule,
  type Week,
} from '@ask-once/contract';
import {
  placeOf,
  repeatedTopics,
  replay,
  timeAt,
  totalsOf,
  type RepeatedTopic,
} from '@ask-once/engine';
import { useMemo, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { useCompany, useWeeks } from '../api/queries';
import { FirstSteps } from '../company/first-steps';
import { useDates } from '../ui/dates';
import { PageTitle } from '../ui/page-title';
import { PlayerBar } from './player-bar';
import { OlderWeekPanel, RepeatedPanel, SameWeekPanel } from './panels';
import { Threads, type Thread } from './threads';
import { Timeline } from './timeline';
import { usePlayer } from './use-player';
import { useRowHeight } from './use-row-height';
import styles from './week-page.module.css';

export function WeekPage() {
  const { weeksAgo = '1' } = useParams();
  const [search] = useSearchParams();
  const company = useCompany();
  const week = useWeeks()[Number(weeksAgo) - 1];
  if (!week) {
    return <Navigate to="/weeks/1" replace />;
  }
  if (!company.isExample && weeksAgo === '1' && week.questions.length === 0) {
    return <FirstSteps company={company} />;
  }
  const withRules = search.get('rules') === 'on' && company.rules.length > 0;
  return (
    <WeekStage
      key={`${weeksAgo} ${String(withRules)}`}
      company={company}
      week={week}
      isOlder={weeksAgo !== '1'}
      rules={withRules ? company.rules : []}
      startsPlaying={search.get('play') === '1'}
    />
  );
}

type WeekStageProps = {
  company: Company;
  week: Week;
  isOlder: boolean;
  rules: readonly Rule[];
  startsPlaying: boolean;
};

function WeekStage({ company, week, isOlder, rules, startsPlaying }: WeekStageProps) {
  const { day } = useDates();
  const player = usePlayer(startsPlaying);
  const span = useMemo(() => engineSpan(week), [week]);
  const replayed = useMemo(
    () => replay(week.questions.map(engineQuestion), rules.map(engineRule)),
    [week, rules],
  );
  const customers = useMemo(
    () =>
      company.customers.filter(({ id }) =>
        replayed.some(({ question }) => question.customerId === id),
      ),
    [company.customers, replayed],
  );
  const rowHeight = useRowHeight(customers.length);
  const repeated = useMemo(
    () => repeatedTopics(replayed.map(({ question }) => question)),
    [replayed],
  );
  const [chosenTopic, setChosenTopic] = useState<string | null>(null);
  const topicId = chosenTopic ?? repeated[0]?.topicId ?? null;
  const hasRules = rules.length > 0;
  const highlights = useMemo(
    () =>
      new Set(
        replayed
          .filter(({ question, outcome }) =>
            hasRules
              ? outcome.kind === 'asksOwner' && outcome.ruleId !== null
              : question.topicId === topicId,
          )
          .map(({ question }) => question.id),
      ),
    [replayed, hasRules, topicId],
  );
  const now = timeAt(span, player.progress);
  const askedByNow = replayed.filter(({ question }) => question.askedAt <= now);
  const threads: Thread[] = hasRules
    ? []
    : replayed
        .filter(({ question }) => question.topicId === topicId)
        .map(({ question }) => ({
          id: question.id,
          place: threadPlace(placeOf(span, question.askedAt), placeOf(span, question.answeredAt)),
          row: customers.findIndex(({ id }) => id === question.customerId),
          isShown: question.askedAt <= now,
        }));

  return (
    <div className={styles.page}>
      <PageTitle title={titleOf(rules.length, isOlder, replayed.length)}>
        <Summary company={company} replayed={replayed} customers={customers.length} />
      </PageTitle>
      <div className={styles.stage}>
        <Timeline
          customers={customers}
          highlights={highlights}
          keepsLastHighlight={hasRules}
          progress={player.progress}
          replayed={replayed}
          rowHeight={rowHeight}
          span={span}
        />
        <div className={styles.player}>
          <PlayerBar player={player} label={`Week of ${day(span.startsAt)}`} />
        </div>
        {hasRules ? (
          isOlder ? (
            <OlderWeekPanel company={company} rules={rules} replayed={replayed} />
          ) : (
            <SameWeekPanel company={company} repeated={repeated} />
          )
        ) : (
          <RepeatedPanel
            company={company}
            repeated={repeated}
            timesSoFar={timesUntil(
              repeated,
              askedByNow.map(({ question }) => question.topicId),
            )}
            topicId={topicId}
            onChoose={setChosenTopic}
          />
        )}
        <Threads threads={threads} goalKey={topicId ?? ''} rowHeight={rowHeight} />
      </div>
    </div>
  );
}

function Summary({
  company,
  replayed,
  customers,
}: {
  company: Company;
  replayed: ReturnType<typeof replay>;
  customers: number;
}) {
  const { questions, answered, toPeople, waited, waitMs } = totalsOf(replayed);
  if (waited === questions) {
    return `${customers} ${customers === 1 ? 'customer' : 'customers'}. ${hoursText(waitMs)} until your replies, added up.`;
  }
  const people = new Set(
    replayed.flatMap(({ outcome }) =>
      outcome.kind === 'asksPerson' ? [...outcome.memberIds] : [],
    ),
  );
  const names = company.members.filter(({ id }) => people.has(id)).map(({ name }) => name);
  return [
    `${answered} ${answered === 1 ? 'question' : 'questions'} answered at once.`,
    ...(toPeople > 0 ? [`${toPeople} went to ${names.join(' or ')}.`] : []),
    `${waited} still waited for you, ${hoursText(waitMs)} until your replies.`,
  ].join(' ');
}

function titleOf(rules: number, isOlder: boolean, questions: number): string {
  if (rules === 0) {
    const waited = questions === 1 ? '1 question' : `${questions} questions`;
    return `${isOlder ? 'The week before' : 'Last week'}, ${waited} waited for you.`;
  }
  const yours = rules === 1 ? 'your rule' : 'your rules';
  return isOlder ? `An older week that ${yours} never saw.` : `Same week, with ${yours}.`;
}

function timesUntil(
  repeated: readonly RepeatedTopic[],
  topicIds: readonly (string | null)[],
): ReadonlyMap<string, number> {
  return new Map(
    repeated.map(({ topicId }) => [topicId, topicIds.filter((id) => id === topicId).length]),
  );
}

function threadPlace(start: number, end: number): number {
  return Math.min(1, Math.max(end, start + 0.125));
}
