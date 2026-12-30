import { silkPaths } from '@ask-once/silk';
import { memo, useId } from 'react';

export type SilkColor = 'wait' | 'good' | 'calm' | 'turning';

type SilkProps = {
  seed: number;
  width: number;
  height: number;
  color: SilkColor;
  x?: number;
  y?: number;
  strength?: number;
};

const colors: Record<SilkColor, readonly [from: string, to: string]> = {
  wait: ['#ffa652', '#ff6a00'],
  good: ['#86dfa6', '#16a34a'],
  calm: ['#d4d6d9', '#9da2a7'],
  turning: ['#fdba74', '#16a34a'],
};

export const Silk = memo(function Silk({
  seed,
  width,
  height,
  color,
  x = 0,
  y = 0,
  strength = 1,
}: SilkProps) {
  const id = useId();
  const [from, to] = colors[color];
  const lines = Math.round(Math.min(30, 9 + height / 4));
  return (
    <g transform={`translate(${x} ${y - height / 2})`} opacity={strength}>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} x2={width}>
        <stop offset="0" stopColor={from} />
        <stop offset={color === 'turning' ? '0.45' : '0.8'} stopColor={to} />
      </linearGradient>
      <g fill="none" stroke={`url(#${id})`} strokeWidth={0.9}>
        {silkPaths({ seed, width, height, lines }).map((path, line) => (
          <path key={line} d={path} opacity={0.45 + 0.5 * (line / lines)} />
        ))}
      </g>
    </g>
  );
});

export function silkHeight(waitMs: number): number {
  const hours = waitMs / 3_600_000;
  return Math.min(104, 18 + 21 * Math.sqrt(hours));
}

export function seedOf(id: string): number {
  return Number.parseInt(id.slice(0, 7), 16);
}
