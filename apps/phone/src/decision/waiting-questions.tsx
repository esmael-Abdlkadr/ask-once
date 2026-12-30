import { deliveryText, notStartedText } from '@ask-once/contract';
import { StyleSheet, View } from 'react-native';
import { useAnswer, useCompany, useWaiting } from '../api/queries';
import { Silk } from '../ui/silk';
import { sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { Decision, type Answering } from './decision';
import { usePageWidth } from '../ui/use-page-width';

export function WaitingQuestions() {
  const company = useCompany();
  const waiting = useWaiting();
  const answer = useAnswer();
  const width = usePageWidth();
  const problem = company.error ?? waiting.error;
  const [question, ...others] = waiting.data?.toReversed() ?? [];

  if (company.data && question) {
    return (
      <>
        <Delivery answer={answer} />
        <Decision key={question.id} answer={answer} company={company.data} question={question} />
        {others.length > 0 && (
          <Words look="small" style={styles.center}>
            {others.length} more after this one.
          </Words>
        )}
      </>
    );
  }
  return (
    <View style={styles.quiet}>
      <Delivery answer={answer} />
      <Silk
        seed={3}
        width={width - sideSpace * 2}
        height={110}
        color={waiting.data ? 'good' : 'calm'}
      />
      <Words look="title" style={styles.center}>
        {waiting.data ? 'Nobody waits\nfor you.' : problem ? 'No connection.' : 'One moment…'}
      </Words>
      <Words look="soft" style={styles.center}>
        New questions from your team come here.
      </Words>
    </View>
  );
}

function Delivery({ answer: { data, isError, isPending, variables } }: { answer: Answering }) {
  if (isPending && variables.email) {
    return <Words look="soft">Sending the email to {variables.email.to}</Words>;
  }
  if (isError && variables.email) {
    return <Words look="problem">{notStartedText(variables.email)}</Words>;
  }
  return (
    data && <Words look={data.state === 'sent' ? 'soft' : 'problem'}>{deliveryText(data)}</Words>
  );
}

const styles = StyleSheet.create({
  quiet: { flex: 1, gap: 18, justifyContent: 'center', paddingBottom: 60 },
  center: { textAlign: 'center' },
});
