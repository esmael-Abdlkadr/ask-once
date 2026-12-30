import type { CustomerPage } from '@ask-once/contract';
import { useState } from 'react';
import { useCompany } from '../api/queries';
import styles from './customer-emails.module.css';
import { EmailForm, type EmailDraft } from './email-form';

export function CustomerEmails({ customer }: { customer: CustomerPage }) {
  const company = useCompany();
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  if (company.isExample) {
    return null;
  }
  return (
    <div className={styles.emails}>
      {customer.notSent.map(({ questionId, by, words }) => (
        <div key={questionId} className={styles.waiting}>
          <p>
            <small>
              {by === 'You' ? 'You wrote this' : `${by} wrote this`}. It is not sent yet.
            </small>
            {words}
          </p>
          <button
            type="button"
            onClick={() => {
              setDraft({ questionId, words });
            }}
          >
            Look and send
          </button>
        </div>
      ))}
      <button
        type="button"
        className={styles.write}
        onClick={() => {
          setDraft({ questionId: null, words: '' });
        }}
      >
        Write an email
      </button>
      {draft && (
        <EmailForm
          company={company}
          customer={customer}
          draft={draft}
          onClose={() => {
            setDraft(null);
          }}
        />
      )}
    </div>
  );
}
