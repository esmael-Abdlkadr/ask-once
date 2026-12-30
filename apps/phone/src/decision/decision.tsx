import {
  amountText,
  draftMessage,
  moneyText,
  outsideLimitText,
  type Company,
  type LiveQuestion,
} from '@ask-once/contract';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnswer } from '../api/queries';
import { Button } from '../ui/button';
import { dates } from '../ui/dates';
import { MessageBox } from '../ui/message-box';
import { seedOf, Silk } from '../ui/silk';
import { sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { Choice } from './choice';
import { usePageWidth } from '../ui/use-page-width';

export function Decision({ company, question }: { company: Company; question: LiveQuestion }) {
  const answer = useAnswer();
  const width = usePageWidth();
  const { moment } = dates(company.timeZone);
  const { id, amount, limit, words, askedAt, deal } = question;
  const customer = company.customers.find((one) => one.id === question.customerId)?.name;
  const worker = company.members.find((one) => one.id === question.askedBy)?.name ?? '';
  const [isYes, setIsYes] = useState(false);
  const [written, setWritten] = useState<string | null>(null);
  const message = written ?? (customer ? draftMessage(question, customer, isYes) : '');
  const offer = limit?.bound === 'atMost' ? `, offer ${amountText(limit.unit, limit.value)}` : '';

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
      {answer.error && <Words look="problem">{answer.error.message}</Words>}
      <Button
        isDisabled={answer.isPending}
        onPress={() => {
          answer.mutate({ id, isYes, words: null, message: message.trim() || null });
        }}
      >
        {customer ? `Answer ${worker} and save it` : `Answer ${worker}`}
      </Button>
      <Words look="small" style={styles.center}>
        Example company. Nothing leaves this app.
      </Words>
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
