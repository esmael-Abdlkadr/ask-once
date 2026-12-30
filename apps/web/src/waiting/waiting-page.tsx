import {
  amountText,
  draftMessage,
  limitText,
  moneyText,
  type Company,
  type LiveQuestion,
} from '@ask-once/contract';
import { useState } from 'react';
import { useAnswer, useCompany, useWaiting } from '../api/queries';
import { Button } from '../ui/button';
import { useDates } from '../ui/dates';
import { PageTitle } from '../ui/page-title';
import { seedOf } from '../ui/silk';
import { SilkStrip } from '../ui/silk-strip';
import styles from './waiting-page.module.css';

export function WaitingPage() {
  const company = useCompany();
  const [question, ...others] = useWaiting().toReversed();
  if (!question) {
    return (
      <div className={styles.quiet}>
        <SilkStrip seed={3} height={90} color="good" strength={0.6} />
        <PageTitle title="Nobody waits for you.">
          New questions from the phones come here.
        </PageTitle>
      </div>
    );
  }
  return (
    <div className={styles.page}>
      <Decision key={question.id} company={company} question={question} />
      {others.length > 0 && <p className={styles.after}>{others.length} more after this one.</p>}
    </div>
  );
}

function Decision({ company, question }: { company: Company; question: LiveQuestion }) {
  const answer = useAnswer();
  const { moment } = useDates();
  const { id, amount, limit, words, askedAt, deal } = question;
  const customer = company.customers.find((one) => one.id === question.customerId);
  const worker = company.members.find((one) => one.id === question.askedBy)?.name ?? '';
  const [isYes, setIsYes] = useState(false);
  const [written, setWritten] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const draft = customer ? draftMessage(question, customer.name, isYes) : '';
  const hasOffer = limit?.bound === 'atMost';
  const message = written ?? draft;

  return (
    <article className={styles.decision}>
      <h1>{words}</h1>
      <SilkStrip seed={seedOf(id)} height={74} color="wait" />
      <p>
        {worker} asked you, {moment(askedAt)}. {whyYou(question)}
      </p>
      {deal && (
        <p>
          It is about the deal “{deal.title}” for {moneyText(deal.amount)}.
          {deal.price !== null && ` A yes makes it ${moneyText(deal.price)}.`}
        </p>
      )}
      <fieldset>
        <legend>Your answer</legend>
        <label>
          <input
            type="radio"
            checked={isYes}
            onChange={() => {
              setIsYes(true);
            }}
          />
          Yes{limit && amount !== null ? `, ${amountText(limit.unit, amount)}` : ''} this time
        </label>
        <label>
          <input
            type="radio"
            checked={!isYes}
            onChange={() => {
              setIsYes(false);
            }}
          />
          No{hasOffer ? `, offer ${amountText(limit.unit, limit.value)}` : ''}
        </label>
      </fieldset>
      <label className={styles.field}>
        <span>A word to {worker}, if you like</span>
        <input
          value={note}
          maxLength={400}
          onChange={({ target }) => {
            setNote(target.value);
          }}
        />
      </label>
      {customer && (
        <label className={styles.message}>
          <span>Message to {customer.name}</span>
          <textarea
            rows={2}
            maxLength={600}
            value={message}
            onChange={({ target }) => {
              setWritten(target.value);
            }}
          />
        </label>
      )}
      {answer.error && (
        <p className={styles.problem} role="alert">
          {answer.error.message}
        </p>
      )}
      <Button
        disabled={answer.isPending}
        onClick={() => {
          answer.mutate({ id, isYes, words: note.trim() || null, message: message.trim() || null });
        }}
      >
        {customer ? `Answer ${worker} and save the message` : `Answer ${worker}`}
      </Button>
      <small>This is an example company. Nothing leaves this app.</small>
    </article>
  );
}

function whyYou({ reason, limit }: LiveQuestion): string {
  switch (reason) {
    case 'outsideLimit':
      return limit ? `Your rule says: ${limitText(limit).toLowerCase()}.` : '';
    case 'noRule':
      return 'There is no rule for this yet.';
    case 'ruleEnded':
      return 'Your rule for this has ended.';
    case 'rulesDisagree':
      return 'Two rules do not agree here.';
    case 'amountUnclear':
      return 'The number is not clear.';
    case 'personDecides':
    case null:
      return '';
  }
}
