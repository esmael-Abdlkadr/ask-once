import type { Company, RuleAbout, RuleDraft } from '@ask-once/contract';
import { useState, type ReactNode } from 'react';
import { useReadRule, useTurnOnRule } from '../api/queries';
import { HoldToAnswer } from '../speech/hold-to-answer';
import { Button } from '../ui/button';
import { RuleCard, type RuleChoice } from './rule-card';
import styles from './rule-maker.module.css';

export type Draft = { choice: RuleChoice; spoken: string; unclear: RuleDraft['unclear'] };

type RuleMakerProps = {
  about: RuleAbout;
  company: Company;
  draft: Draft | null;
  example: string;
  children?: ReactNode;
  onDraft: (draft: Draft | null) => void;
  onTurnedOn: () => void;
};

export function RuleMaker({
  about,
  company,
  draft,
  example,
  children,
  onDraft,
  onTurnedOn,
}: RuleMakerProps) {
  const read = useReadRule();
  const turnOn = useTurnOnRule();
  const [said, setSaid] = useState<string | null>(null);
  const problem = read.error ?? turnOn.error;

  async function hear(spoken: string) {
    setSaid(spoken);
    onDraft(null);
    turnOn.reset();
    const { limit, answer, deciders, validUntil, unclear } = await read.mutateAsync({
      about,
      spoken,
    });
    onDraft({
      spoken,
      unclear,
      choice: { limit, answer, deciders, validUntil, customerId: null },
    });
  }

  async function save({ choice, spoken }: Draft) {
    await turnOn.mutateAsync({ about, spoken, ...choice });
    onTurnedOn();
  }

  return (
    <div className={styles.maker}>
      <HoldToAnswer
        example={example}
        isBusy={read.isPending || turnOn.isPending}
        isRead={draft?.unclear === null}
        spoken={said}
        onSaid={(words) => {
          hear(words).catch(() => undefined);
        }}
      />
      {problem && (
        <p className={styles.problem} role="alert">
          {problem.message}
        </p>
      )}
      {draft?.unclear === 'twoNumbers' && (
        <p className={styles.problem} role="alert">
          I heard two numbers. Say it again with “up to” before the limit.
        </p>
      )}
      {draft?.unclear === null && (
        <>
          <RuleCard
            about={about}
            choice={draft.choice}
            company={company}
            onChange={(choice) => {
              onDraft({ ...draft, choice });
            }}
          />
          {children}
          <div className={styles.actions}>
            <Button
              disabled={turnOn.isPending}
              onClick={() => {
                save(draft).catch(() => undefined);
              }}
            >
              Turn on this rule
            </Button>
            <Button
              look="quiet"
              onClick={() => {
                setSaid(null);
                onDraft(null);
              }}
            >
              Say it again
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
