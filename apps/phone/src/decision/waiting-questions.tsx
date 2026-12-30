import { StyleSheet, View } from 'react-native';
import { useCompany, useWaiting } from '../api/queries';
import { Silk } from '../ui/silk';
import { sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { Decision } from './decision';
import { usePageWidth } from '../ui/use-page-width';

export function WaitingQuestions() {
  const company = useCompany();
  const waiting = useWaiting();
  const width = usePageWidth();
  const problem = company.error ?? waiting.error;
  const [question, ...others] = waiting.data?.toReversed() ?? [];

  if (company.data && question) {
    return (
      <>
        <Decision key={question.id} company={company.data} question={question} />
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

const styles = StyleSheet.create({
  quiet: { flex: 1, gap: 18, justifyContent: 'center', paddingBottom: 60 },
  center: { textAlign: 'center' },
});
