import {
  amountText,
  answerButton,
  answerEmail,
  draftMessage,
  lastLine,
  moneyText,
  outsideLimitText,
  receiverOf,
  type Company,
  type LiveQuestion,
  type Receiver,
} from '@ask-once/contract';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { useAnswer } from '../api/queries';
import { Button } from '../ui/button';
import { dates } from '../ui/dates';
import { MessageBox } from '../ui/message-box';
import { seedOf, Silk } from '../ui/silk';
import { sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { Choice } from './choice';
import { usePageWidth } from '../ui/use-page-width';

export type Answering = ReturnType<typeof useAnswer>;

type DecisionProps = { company: Company; question: LiveQuestion; answer: Answering };

export function Decision({ company, question, answer }: DecisionProps) {
  const width = usePageWidth();
  const { moment } = dates(company.timeZone);
  const { id, amount, limit, words, askedAt, deal } = question;
  const customer = company.customers.find((one) => one.id === question.customerId)?.name;
  const worker = company.members.find((one) => one.id === question.askedBy)?.name ?? '';
  const [isYes, setIsYes] = useState(false);
  const [written, setWritten] = useState<string | null>(null);
  const message = written ?? (customer ? draftMessage(question, customer, isYes) : '');
  const receiver = receiverOf(company, question);
  const offer = limit?.bound === 'atMost' ? `, offer ${amountText(limit.unit, limit.value)}` : '';

  function send(chosen: Receiver | null) {
    const text = message.trim();
    answer.mutate({
      id,
      isYes,
      words: null,
      message: text || null,
      email:
        chosen && text ? answerEmail(Crypto.randomUUID(), company, question, chosen, text) : null,
    });
  }

  return (
    <View style={styles.decision}>
      <Words look="title">{words}</Words>
      <Silk seed={seedOf(id)} width={width - sideSpace * 2} height={84} color="wait" />
      <Words look="large">{whyYou(question)}</Words>
      <Words look="soft">
        {worker} asked you, {moment(askedAt)}.
      </Words>
      {deal && (
        <Words>
          {deal.title}, {moneyText(deal.amount)}.
          {deal.price !== null && ` A yes makes it ${moneyText(deal.price)}.`}
        </Words>
      )}
      <View>
        <Choice
          isChosen={isYes}
          onChoose={() => {
            setIsYes(true);
          }}
        >
          {limit && amount !== null
            ? `Yes, ${amountText(limit.unit, amount)} this time`
            : 'Yes, this time'}
        </Choice>
        <Choice
          isChosen={!isYes}
          onChoose={() => {
            setIsYes(false);
          }}
        >
          {`No${offer}`}
        </Choice>
      </View>
      {customer && (
        <MessageBox label={`Message to ${customer}`} words={message} onChange={setWritten} />
      )}
      {answer.error && answer.variables.id === id && (
        <Words look="problem">{answer.error.message}</Words>
      )}
      <Button
        isDisabled={answer.isPending}
        onPress={() => {
          send(receiver);
        }}
      >
        {answerButton(worker, customer, receiver)}
      </Button>
      {receiver && (
        <Pressable
          accessibilityRole="button"
          disabled={answer.isPending}
          onPress={() => {
            send(null);
          }}
        >
          <Words look="soft" style={styles.center}>
            Answer {worker}, send no email
          </Words>
        </Pressable>
      )}
      {customer && (
        <Words look="small" style={styles.center}>
          {lastLine(company, receiver)}
        </Words>
      )}
    </View>
  );
}

function whyYou({ reason, limit }: LiveQuestion): string {
  switch (reason) {
    case 'outsideLimit':
      return limit ? `This is ${outsideLimitText(limit)}.` : 'This is outside your limit.';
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
      return 'You can decide this.';
  }
}

const styles = StyleSheet.create({
  decision: { gap: 16, paddingTop: 8 },
  center: { textAlign: 'center' },
});
