import type { ReactNode } from 'react';
import styles from './page-title.module.css';

export function PageTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div>
      <h1 className={styles.title}>{title}</h1>
      {children !== undefined && <p className={styles.line}>{children}</p>}
    </div>
  );
}
