const hourMs = 3_600_000;
const dayMs = 24 * hourMs;
const morning = 6 / 24;
const evening = 20 / 24;
const nightShare = 0.12;

export type Span = { startsAt: number; days: number };

export function timeAt({ startsAt, days }: Span, progress: number): number {
  const position = clamp(progress) * days;
  const day = Math.min(Math.floor(position), days - 1);
  return startsAt + (day + clockAt(position - day)) * dayMs;
}

export function progressAt({ startsAt, days }: Span, time: number): number {
  const position = clamp((time - startsAt) / (days * dayMs)) * days;
  const day = Math.min(Math.floor(position), days - 1);
  return (day + playedAt(position - day)) / days;
}

export function placeOf({ startsAt, days }: Span, time: number): number {
  return clamp((time - startsAt) / (days * dayMs));
}

function clockAt(played: number): number {
  if (played <= nightShare) {
    return between(0, morning, played / nightShare);
  }
  if (played >= 1 - nightShare) {
    return between(evening, 1, (played - 1 + nightShare) / nightShare);
  }
  return between(morning, evening, (played - nightShare) / (1 - 2 * nightShare));
}

function playedAt(clock: number): number {
  if (clock <= morning) {
    return (clock / morning) * nightShare;
  }
  if (clock >= evening) {
    return 1 - nightShare + ((clock - evening) / (1 - evening)) * nightShare;
  }
  return between(nightShare, 1 - nightShare, (clock - morning) / (evening - morning));
}

function between(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
