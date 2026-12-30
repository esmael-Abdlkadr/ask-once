import { useState } from 'react';
import { useWriteNote } from '../api/customers';
import { FormProblem } from '../ui/form';
import styles from './note-form.module.css';

export function NoteForm({ customerId }: { customerId: string }) {
  const write = useWriteNote(customerId);
  const [words, setWords] = useState('');
  return (
    <>
      <form
        className={styles.note}
        onSubmit={(event) => {
          event.preventDefault();
          write.mutate(words.trim(), {
            onSuccess: () => {
              setWords('');
            },
          });
        }}
      >
        <input
          value={words}
          maxLength={600}
          placeholder="Write what happened, for example a phone call"
          aria-label="Write a note"
          onChange={({ target }) => {
            setWords(target.value);
          }}
        />
        <button type="submit" disabled={words.trim() === '' || write.isPending}>
          Save
        </button>
      </form>
      <FormProblem error={write.error} />
    </>
  );
}
