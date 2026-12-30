import { Plus } from 'lucide-react';
import styles from './add-button.module.css';

type AddButtonProps = { children: string; onlyOnPhone?: boolean; onClick: () => void };

export function AddButton({ children, onlyOnPhone = false, onClick }: AddButtonProps) {
  return (
    <button
      type="button"
      className={styles.add}
      data-phone-only={onlyOnPhone}
      aria-label={children}
      onClick={onClick}
    >
      <Plus size={26} strokeWidth={2.2} aria-hidden="true" />
      <span>{children}</span>
    </button>
  );
}
