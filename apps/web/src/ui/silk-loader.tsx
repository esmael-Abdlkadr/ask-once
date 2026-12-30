import { Silk } from './silk';
import styles from './silk-loader.module.css';

export function SilkLoader() {
  return (
    <div className={styles.loader} role="status" aria-label="Loading">
      <svg width={260} height={64}>
        <Silk seed={11} width={260} height={64} y={32} color="calm" />
      </svg>
    </div>
  );
}
