import { useLayoutEffect, useRef, useState } from 'react';
import styles from './threads.module.css';

type Point = { x: number; y: number };
export type Thread = { id: string; place: number; row: number; isShown: boolean };

type Box = { left: number; top: number; width: number; height: number };
type Places = { chart: Box; goal: Point };

type ThreadsProps = {
  threads: readonly Thread[];
  goalKey: string;
  rowHeight: number;
};

const shortestTurn = 44;

export function Threads({ threads, goalKey, rowHeight }: ThreadsProps) {
  const drawing = useRef<SVGSVGElement>(null);
  const [places, setPlaces] = useState<Places | null>(null);

  useLayoutEffect(() => {
    const stage = drawing.current?.parentElement;
    if (!stage) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setPlaces(measurePlaces(stage));
    });
    observer.observe(stage);
    return () => {
      observer.disconnect();
    };
  }, [goalKey]);

  return (
    <svg ref={drawing} className={styles.threads} aria-hidden="true">
      {places &&
        threads.map(({ id, isShown, ...start }, index) => (
          <path
            key={id}
            d={threadPath(places, rowHeight, start, index - (threads.length - 1) / 2)}
            pathLength={1}
            data-shown={isShown}
          />
        ))}
      {places && threads.length > 0 && <circle cx={places.goal.x} cy={places.goal.y} r={5.5} />}
    </svg>
  );
}

function threadPath(
  { chart, goal }: Places,
  rowHeight: number,
  { place, row }: Pick<Thread, 'place' | 'row'>,
  lane: number,
): string {
  const rows = Math.round(chart.height / rowHeight);
  const nearestGap = Math.round((goal.y - chart.top) / rowHeight);
  const laneY = chart.top + Math.min(rows, Math.max(0, nearestGap)) * rowHeight + lane * 1.6;
  const chartEnd = chart.left + chart.width;
  const numbersEnd = chartEnd + (goal.x - chartEnd) * 0.72;
  const middle = (numbersEnd + goal.x) / 2;
  const x = chart.left + place * chart.width;
  const joinX = Math.max(chartEnd, x + shortestTurn);
  const y = chart.top + (row + 0.5) * rowHeight;
  const bend = (joinX - x) * 0.55;
  return [
    `M${x} ${y}`,
    `C${x + bend} ${y} ${joinX - bend} ${laneY} ${joinX} ${laneY}`,
    `L${numbersEnd} ${laneY}`,
    `C${middle} ${laneY} ${middle} ${goal.y} ${goal.x} ${goal.y}`,
  ].join('');
}

function measurePlaces(stage: HTMLElement): Places | null {
  const chart = stage.querySelector('[data-chart]')?.getBoundingClientRect();
  const goal = stage.querySelector('[data-goal]')?.getBoundingClientRect();
  const whole = stage.getBoundingClientRect();
  if (!chart || !goal || goal.left < chart.right) {
    return null;
  }
  return {
    chart: {
      left: chart.left - whole.left,
      top: chart.top - whole.top,
      width: chart.width,
      height: chart.height,
    },
    goal: { x: goal.left - whole.left, y: goal.top - whole.top + goal.height / 2 },
  };
}
