import { useCallback, useEffect, useState } from 'react';

const lengthMs = 20_000;

export type Player = {
  progress: number;
  isPlaying: boolean;
  lengthMs: number;
  toggle: () => void;
  moveTo: (progress: number) => void;
};

export function usePlayer(startsPlaying: boolean): Player {
  const [progress, setProgress] = useState(startsPlaying ? 0 : 1);
  const [isPlaying, setIsPlaying] = useState(startsPlaying);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let frame = 0;
    let previous: number | null = null;
    const step = (now: number) => {
      const passed = previous === null ? 0 : now - previous;
      previous = now;
      setProgress((current) => Math.min(1, current + passed / lengthMs));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isPlaying]);

  if (isPlaying && progress === 1) {
    setIsPlaying(false);
  }

  const toggle = useCallback(() => {
    setProgress((current) => (current === 1 ? 0 : current));
    setIsPlaying((current) => !current);
  }, []);

  const moveTo = useCallback((next: number) => {
    setIsPlaying(false);
    setProgress(next);
  }, []);

  return { progress, isPlaying, lengthMs, toggle, moveTo };
}
