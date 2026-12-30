import { useSyncExternalStore } from 'react';

const smallest = 41;
const largest = 56;
const onPhone = 44;
const phoneScreen = 760;
const wideScreen = 1180;
const heightOfTheRest = 344;

export function useRowHeight(rows: number): number {
  const height = useSyncExternalStore(listenToResize, () => window.innerHeight);
  const width = useSyncExternalStore(listenToResize, () => window.innerWidth);
  if (width < phoneScreen) {
    return onPhone;
  }
  if (width < wideScreen) {
    return largest;
  }
  return Math.min(largest, Math.max(smallest, Math.floor((height - heightOfTheRest) / rows)));
}

function listenToResize(listener: () => void): () => void {
  window.addEventListener('resize', listener);
  return () => {
    window.removeEventListener('resize', listener);
  };
}
