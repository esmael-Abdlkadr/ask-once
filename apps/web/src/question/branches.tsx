import { useLayoutEffect, useRef, useState } from 'react';
import { Silk } from '../ui/silk';
import styles from './branches.module.css';

type Shape = { width: number; rows: readonly number[] };

const start = { x: 1, y: 44 };
const waveX = 26;
const waveHeight = 54;
const branchEnd = 58;

export function Branches() {
  const drawing = useRef<SVGSVGElement>(null);
  const [{ width, rows }, setShape] = useState<Shape>({ width: 0, rows: [] });

  useLayoutEffect(() => {
    const list = drawing.current?.nextElementSibling;
    if (!(list instanceof HTMLElement)) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setShape({
        width: list.clientWidth,
        rows: Array.from(list.children, rowCenter),
      });
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <svg ref={drawing} className={styles.branches} aria-hidden="true">
      {width > 0 && (
        <Silk
          seed={42}
          x={waveX}
          y={waveHeight / 2}
          width={Math.min(320, width - waveX)}
          height={waveHeight}
          color="turning"
        />
      )}
      <path
        className={styles.stem}
        d={`M${waveX} ${waveHeight / 2}Q${start.x} ${waveHeight / 2} ${start.x} ${start.y + 30}`}
      />
      {rows.map((row) => (
        <g key={row}>
          <path
            className={styles.branch}
            d={`M${start.x} ${start.y + 20}C${start.x} ${row} ${start.x + 22} ${row} ${branchEnd} ${row}`}
          />
          <circle className={styles.dot} cx={branchEnd} cy={row} r={4.5} />
        </g>
      ))}
    </svg>
  );
}

function rowCenter(row: Element): number {
  return row instanceof HTMLElement ? row.offsetTop + Math.min(row.offsetHeight, 37) / 2 : 0;
}
