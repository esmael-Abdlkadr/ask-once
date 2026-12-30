import { waitText, type Company } from '@ask-once/contract';
import { placeOf, progressAt, timeAt, type Span } from '@ask-once/engine';
import { Check } from 'lucide-react';
import { memo, useId, useMemo } from 'react';
import { Link } from 'react-router';
import { useDates } from '../ui/dates';
import { Initial } from '../ui/initial';
import { Silk } from '../ui/silk';
import { useElementSize } from '../ui/use-element-size';
import { isWaitingAt, ribbonsOf, waitedUntil, type Ribbon, type WeekQuestion } from './ribbons';
import styles from './timeline.module.css';

type TimelineProps = {
  customers: Company['customers'];
  highlights: ReadonlySet<string>;
  keepsLastHighlight: boolean;
  progress: number;
  replayed: readonly WeekQuestion[];
  rowHeight: number;
  span: Span;
};

const dayMs = 86_400_000;
const bubbleShare = 0.1;

export function Timeline({
  customers,
  highlights,
  keepsLastHighlight,
  progress,
  replayed,
  rowHeight,
  span,
}: TimelineProps) {
  const [chart, { width }] = useElementSize<HTMLDivElement>();
  const { weekday, dayOfMonth } = useDates();
  const now = timeAt(span, progress);
  const playX = placeOf(span, now) * width;
  const rows = useMemo(
    () =>
      customers.map((customer) => ({
        customer,
        asked: replayed.filter(({ question }) => question.customerId === customer.id),
      })),
    [customers, replayed],
  );
  const ribbons = useMemo(
    () =>
      ribbonsOf(
        replayed,
        customers.map(({ id }) => id),
        span,
        { width, rowHeight },
      ),
    [replayed, customers, span, width, rowHeight],
  );
  const bubble = ribbons
    .filter(({ asked }) => highlights.has(asked.question.id) && asked.question.askedAt <= now)
    .findLast(
      ({ asked }) =>
        progress - progressAt(span, asked.question.askedAt) < bubbleShare ||
        (keepsLastHighlight && progress === 1),
    );

  return (
    <div className={styles.timeline}>
      <ul className={styles.names}>
        {rows.map(({ customer: { id, name } }) => (
          <li key={id} style={{ height: rowHeight }}>
            <Link to={`/customers/${id}`}>
              <Initial name={name} />
              {name}
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.week}>
        <ol className={styles.days}>
          {Array.from(
            { length: span.days },
            (_, day) => span.startsAt + day * dayMs + dayMs / 2,
          ).map((noon) => (
            <li key={noon}>
              {weekday(noon)} {dayOfMonth(noon)}
            </li>
          ))}
        </ol>
        <div
          ref={chart}
          data-chart
          className={styles.chart}
          style={{ height: customers.length * rowHeight }}
        >
          {width > 0 && (
            <>
              <Waves
                days={span.days}
                ribbons={ribbons}
                width={width}
                height={customers.length * rowHeight}
                playX={playX}
              />
              <Checks ribbons={ribbons} now={now} />
              <div className={styles.playLine} style={{ transform: `translateX(${playX}px)` }} />
              {bubble && <Bubble ribbon={bubble} width={width} customers={customers} />}
            </>
          )}
        </div>
      </div>
      <ul className={styles.waits} aria-label="Waited for you">
        {rows.map(({ customer, asked }) => {
          const waited = waitedUntil(asked, now);
          return (
            <li
              key={customer.id}
              style={{ height: rowHeight }}
              data-waiting={progress < 1 && asked.some((one) => isWaitingAt(one, now))}
              data-empty={waited === 0}
            >
              {waited === 0 ? '0 min' : waitText(waited)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type WavesProps = {
  days: number;
  ribbons: readonly Ribbon[];
  width: number;
  height: number;
  playX: number;
};

function Waves({ days, ribbons, width, height, playX }: WavesProps) {
  const clip = useId();
  return (
    <svg className={styles.waves} width={width} height={height} aria-hidden="true">
      <clipPath id={clip}>
        <rect x={-10} y={-60} width={playX + 10} height={height + 120} />
      </clipPath>
      {Array.from({ length: days - 1 }, (_, index) => index + 1).map((day) => (
        <line
          key={day}
          x1={(day / days) * width}
          x2={(day / days) * width}
          y1={0}
          y2={height}
          stroke="var(--line)"
        />
      ))}
      <AllSilk ribbons={ribbons} strength={0.17} />
      <g clipPath={`url(#${clip})`}>
        <AllSilk ribbons={ribbons} strength={1} />
      </g>
    </svg>
  );
}

const AllSilk = memo(function AllSilk({
  ribbons,
  strength,
}: {
  ribbons: readonly Ribbon[];
  strength: number;
}) {
  return ribbons.map(({ asked, seed, ...place }) => {
    const waits = asked.outcome.kind === 'asksOwner';
    return (
      <Silk
        key={asked.question.id}
        {...place}
        seed={seed}
        color={waits ? 'wait' : 'good'}
        strength={waits ? strength : strength * 0.38}
      />
    );
  });
});

function Checks({ ribbons, now }: { ribbons: readonly Ribbon[]; now: number }) {
  return ribbons
    .filter(({ asked }) => asked.outcome.kind !== 'asksOwner' && asked.question.askedAt <= now)
    .map(({ asked, x, y }) => (
      <span key={asked.question.id} className={styles.check} style={{ left: x, top: y }}>
        <Check size={13} strokeWidth={3.4} aria-label="Answered by your rule" />
      </span>
    ));
}

function Bubble({
  ribbon: { asked, x, y, width: ribbonWidth },
  width,
  customers,
}: {
  ribbon: Ribbon;
  width: number;
  customers: Company['customers'];
}) {
  const { moment } = useDates();
  const { customerId, askedAt, words } = asked.question;
  const isRight = x > width / 2;
  return (
    <div
      className={styles.bubble}
      data-side={isRight ? 'left' : 'right'}
      style={isRight ? { right: width - x + 14, top: y } : { left: x + ribbonWidth + 14, top: y }}
    >
      <strong>
        {customers.find(({ id }) => id === customerId)?.name}, {moment(askedAt)}
      </strong>
      {words}
      {asked.outcome.kind === 'asksOwner' && asked.outcome.reason === 'outsideLimit' && (
        <em>Outside your limit, so it comes to you.</em>
      )}
    </div>
  );
}
