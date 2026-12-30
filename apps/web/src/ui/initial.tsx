import styles from './initial.module.css';

export function Initial({ name, size = 'small' }: { name: string; size?: 'small' | 'large' }) {
  return (
    <span className={`${styles.initial} ${styles[size]}`} aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}
