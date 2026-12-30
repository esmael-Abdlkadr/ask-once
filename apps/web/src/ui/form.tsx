import type { ComponentProps, ReactNode } from 'react';
import styles from './form.module.css';

type FormProps = { children: ReactNode; onSave: (form: FormData) => void };

export function Form({ children, onSave }: FormProps) {
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(new FormData(event.currentTarget));
      }}
    >
      {children}
    </form>
  );
}

export function TextField({ label, ...input }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <input autoComplete="off" {...input} />
    </label>
  );
}

export function SelectField({
  label,
  children,
  ...select
}: ComponentProps<'select'> & { label: string }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <select {...select}>{children}</select>
    </label>
  );
}

export function TextArea({ label, ...area }: ComponentProps<'textarea'> & { label: string }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <textarea {...area} />
    </label>
  );
}

export function FieldPair({ children }: { children: ReactNode }) {
  return <div className={styles.pair}>{children}</div>;
}

export function FormEnd({ children }: { children: ReactNode }) {
  return <div className={styles.end}>{children}</div>;
}

export function FormProblem({ error }: { error: Error | null }) {
  return (
    error && (
      <p className={styles.problem} role="alert">
        {error.message}
      </p>
    )
  );
}

export function textOf(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}
