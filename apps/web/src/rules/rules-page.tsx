import { decidersText, limitText, type RuleAbout } from '@ask-once/contract';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCompany } from '../api/queries';
import { RuleMaker, type Draft } from '../question/rule-maker';
import { Button } from '../ui/button';
import { useDates } from '../ui/dates';
import { PageTitle } from '../ui/page-title';
import { SilkStrip } from '../ui/silk-strip';
import { seedOf } from '../ui/silk';
import styles from './rules-page.module.css';

export function RulesPage() {
  const company = useCompany();
  const { fullDay } = useDates();
  const { rules, topics, members, customers } = company;
  return (
    <div className={styles.page}>
      <PageTitle title="Rules">
        {rules.length === 0
          ? 'No rule yet. Answer one question, and the first rule is here.'
          : 'Your team can say yes to this without you.'}
      </PageTitle>
      <div className={styles.columns}>
        <ul className={styles.list}>
          {rules.map(({ id, topicId, customerId, limit, answer, deciders, version, ...rule }) => (
            <li key={id}>
              <Link to={`/questions/${topicId}`}>
                <span className={styles.text}>
                  <small>
                    {topics.find((topic) => topic.id === topicId)?.question}
                    {customerId &&
                      ` Only ${customers.find((one) => one.id === customerId)?.name ?? ''}`}
                  </small>
                  <strong>{limit ? limitText(limit) : (answer ?? 'Yes')}</strong>
                  <small>
                    {decidersText(deciders, members)}. Until {fullDay(rule.validUntil)}. Version{' '}
                    {version}.
                  </small>
                </span>
                <span className={styles.wave}>
                  <SilkStrip seed={seedOf(id)} height={44} color="good" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <OwnRule />
      </div>
    </div>
  );
}

function OwnRule() {
  const company = useCompany();
  const [question, setQuestion] = useState('');
  const [about, setAbout] = useState<RuleAbout | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  if (about) {
    return (
      <section className={styles.own}>
        <h2>{question}</h2>
        <RuleMaker
          about={about}
          company={company}
          draft={draft}
          example="Up to 200 dollars, just do it. Above that, ask me."
          onDraft={setDraft}
          onTurnedOn={() => {
            setAbout(null);
            setDraft(null);
            setQuestion('');
          }}
        />
        <Button
          look="quiet"
          onClick={() => {
            setAbout(null);
            setDraft(null);
          }}
        >
          Change the question
        </Button>
      </section>
    );
  }
  return (
    <form
      className={styles.own}
      onSubmit={(event) => {
        event.preventDefault();
        setAbout({ kind: 'newQuestion', question: question.trim() });
      }}
    >
      <h2>Which question do you hear every week?</h2>
      <p>Take one from your own company. Then say the answer once.</p>
      <input
        required
        minLength={5}
        maxLength={120}
        value={question}
        placeholder="Can I order material?"
        aria-label="A question from your team"
        onChange={({ target }) => {
          setQuestion(target.value);
        }}
      />
      <Button type="submit" disabled={question.trim().length < 5}>
        Answer it once
      </Button>
    </form>
  );
}
