export type SilkShape = {
  seed: number;
  width: number;
  height: number;
  lines: number;
};

const steps = 28;

export function silkPaths({ seed, width, height, lines }: SilkShape): string[] {
  const random = randomFrom(seed);
  const phase = random() * Math.PI * 2;
  const turn = random() < 0.5 ? 1 : -1;
  const peak = 0.75 + random() * 0.5;
  const fold = 0.7 + random() * 0.6;

  return Array.from({ length: lines }, (_, line) => {
    const lane = lines === 1 ? 0 : (line / (lines - 1)) * 2 - 1;
    const points = Array.from({ length: steps + 1 }, (_, step) => {
      const along = step / steps;
      const swell = Math.sin(Math.PI * along ** peak) ** 1.6;
      const drift = Math.sin(Math.PI * 2 * (fold * along + lane * 0.22) + phase);
      const spread = 0.74 * ((lane + 0.42 * drift) / 1.42);
      const flow = 0.26 * turn * Math.sin(2 * Math.PI * along);
      return [along * width, (height / 2) * (1 + swell * (spread + flow))] as const;
    });
    return smoothPath(points);
  });
}

function smoothPath(points: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = points;
  if (!first) {
    return '';
  }
  let path = `M${round(first[0])} ${round(first[1])}`;
  let previous = first;
  for (const point of rest) {
    const middle = [(previous[0] + point[0]) / 2, (previous[1] + point[1]) / 2] as const;
    path += `Q${round(previous[0])} ${round(previous[1])} ${round(middle[0])} ${round(middle[1])}`;
    previous = point;
  }
  return `${path}L${round(previous[0])} ${round(previous[1])}`;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function randomFrom(seed: number): () => number {
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}
