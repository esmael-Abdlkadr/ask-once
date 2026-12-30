import type { ComponentProps } from 'react';
import styles from './button.module.css';

type ButtonProps = ComponentProps<'button'> & { look?: 'strong' | 'quiet' };

export function Button({ look = 'strong', type = 'button', ...props }: ButtonProps) {
  return <button {...props} type={type} className={styles[look]} />;
}
