import { silkPaths } from '@ask-once/silk';
import { useId, useMemo } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

export type SilkColor = 'wait' | 'good' | 'calm' | 'turning';

type SilkProps = { seed: number; width: number; height: number; color: SilkColor };

const inks: Record<SilkColor, readonly [from: string, to: string]> = {
  wait: ['#ffa652', '#ff6a00'],
  good: ['#86dfa6', '#16a34a'],
  calm: ['#d4d6d9', '#9da2a7'],
  turning: ['#ffa652', '#16a34a'],
};

const lines = 30;

export function Silk({ seed, width, height, color }: SilkProps) {
  const id = useId();
  const [from, to] = inks[color];
  const paths = useMemo(() => silkPaths({ seed, width, height, lines }), [seed, width, height]);
  return (
    <Svg width={width} height={height} accessibilityElementsHidden>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={width} y2={0}>
          <Stop offset={0} stopColor={from} />
          <Stop offset={color === 'turning' ? 0.45 : 0.8} stopColor={to} />
        </LinearGradient>
      </Defs>
      <G fill="none" stroke={`url(#${id})`} strokeWidth={0.9}>
        {paths.map((path, line) => (
          <Path key={path} d={path} opacity={0.45 + 0.5 * (line / lines)} />
        ))}
      </G>
    </Svg>
  );
}

export function seedOf(id: string): number {
  return Number.parseInt(id.slice(0, 7), 16);
}
