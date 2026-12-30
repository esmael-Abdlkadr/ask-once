import { Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import styles from './player-bar.module.css';
import type { Player } from './use-player';

export function PlayerBar({ player, label }: { player: Player; label: string }) {
  const { progress, isPlaying, lengthMs, toggle, moveTo } = player;
  return (
    <div className={styles.bar}>
      <button
        type="button"
        className={styles.play}
        onClick={toggle}
        aria-label={isPlaying ? 'Pause' : 'Play the week'}
      >
        {isPlaying ? (
          <Pause size={24} fill="currentColor" strokeWidth={0} />
        ) : (
          <Play size={24} fill="currentColor" strokeWidth={0} />
        )}
      </button>
      <span className={styles.label}>{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={progress}
        aria-label="Place in the week"
        style={{ '--played': `${progress * 100}%` } as CSSProperties}
        onChange={({ target }) => {
          moveTo(target.valueAsNumber);
        }}
      />
      <span className={styles.time}>
        {clock(progress * lengthMs)} of {clock(lengthMs)}
      </span>
    </div>
  );
}

function clock(ms: number): string {
  const seconds = Math.floor(ms / 1_000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
