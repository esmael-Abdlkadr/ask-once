import {
  amountText,
  joinNames,
  limitText,
  namesOf,
  type Company,
  type GivenAnswer,
  type LiveQuestion,
} from '@ask-once/contract';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dates } from '../ui/dates';
import { seedOf, Silk } from '../ui/silk';
import { colors, fonts, sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { WriteToCustomer } from './write-to-customer';
import { usePageWidth } from '../ui/use-page-width';

type AskedQuestionProps = { company: Company; question: LiveQuestion };

export function AskedQuestion({ company, question }: AskedQuestionProps) {
  const { answer } = question;
  const customer = company.customers.find(({ id }) => id === question.customerId)?.name;
  if (!answer) {
    return <NoAnswerYet company={company} question={question} />;
  }
  return (
    <>
      <Words look="title">{titleOf(answer)}</Words>
      <Wave question={question} />
      <Words look="large">{reasonOf(question, answer, customer)}</Words>
      <Proof company={company} answer={answer} />
      {customer && (
        <WriteToCustomer
          isExample={company.isExample}
          question={question}
          answer={answer}
          customer={customer}
        />
      )}
    </>
  );
}

function NoAnswerYet({ company, question }: AskedQuestionProps) {
  const names = joinNames(namesOf(question.waitsFor, company.members));
  const { moment } = dates(company.timeZone);
  return (
    <>
      <Words look="title">{names} has to decide.</Words>
      <Wave question={question} />
      <Words look="large">“{question.words}”</Words>
      <Words look="soft">
        {names} got your question, {moment(question.askedAt)}. The answer comes here.
      </Words>
      <Words look="soft">Please do not promise anything before that.</Words>
    </>
  );
}

function Wave({ question: { id, answer } }: { question: LiveQuestion }) {
  const width = usePageWidth();
  const color = answer ? (answer.isYes ? 'turning' : 'calm') : 'wait';
  return <Silk seed={seedOf(id)} width={width - sideSpace * 2} height={130} color={color} />;
}

function Proof({ company, answer }: { company: Company; answer: GivenAnswer }) {
  const { clock, day } = dates(company.timeZone);
  const { proof } = answer;
  return (
    <View style={styles.proof}>
      {proof?.limit && <Line name="Rule">{limitText(proof.limit)}</Line>}
      {proof && (
        <Line name="Set by">
          {proof.setBy}, {day(proof.setAt)}
        </Line>
      )}
      {proof && proof.learnedFrom > 0 && (
        <Line name="From">
          {proof.learnedFrom} old {proof.learnedFrom === 1 ? 'question' : 'questions'}
        </Line>
      )}
      <View style={styles.saved}>
        <Svg width={22} height={22} fill="none" stroke={colors.good} strokeWidth={2.4}>
          <Path d="m3 12 5 5L19 5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Words>Saved as proof, {clock(answer.at)}</Words>
      </View>
    </View>
  );
}

function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Words>
      <Words style={styles.name}>{name}: </Words>
      {children}
    </Words>
  );
}

function titleOf({ isYes, proof, words }: GivenAnswer): string {
  if (proof && !proof.limit && words) {
    return words;
  }
  return isYes ? 'Yes, you can.' : 'No, not this time.';
}

function reasonOf(
  { amount, words }: LiveQuestion,
  { proof, by, words: answered }: GivenAnswer,
  customer: string | undefined,
): string {
  if (!proof) {
    return answered ? `${by}: “${answered}”` : `${by} decided this.`;
  }
  if (!proof.limit || amount === null) {
    return `“${words}”`;
  }
  const what = amountText(proof.limit.unit, amount);
  return `${what}${customer ? ` for ${customer}` : ''} is inside the limit.`;
}

const styles = StyleSheet.create({
  proof: { gap: 5 },
  name: { fontFamily: fonts.medium },
  saved: { alignItems: 'center', flexDirection: 'row', gap: 11, marginTop: 10 },
});
