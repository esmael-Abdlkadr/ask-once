import type { LiveQuestion } from '@ask-once/contract';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMyQuestions } from '../api/queries';
import type { Unsent } from '../outbox/create-outbox';
import { useUnsent } from '../outbox/outbox';
import { BackHeader } from '../ui/header';
import { Screen } from '../ui/screen';
import { colors } from '../ui/theme';
import { Words } from '../ui/words';

export default function MyQuestions() {
  const unsent = useUnsent();
  const asked = useMyQuestions().data ?? [];
  return (
    <Screen header={<BackHeader />}>
      <Words look="title" style={styles.title}>
        Your questions
      </Words>
      {unsent.toReversed().map(({ ask, state }) => (
        <Row key={ask.id} id={ask.id} words={ask.words} status={unsentStatus(state)} color="wait" />
      ))}
      {asked.map((question) => (
        <Row
          key={question.id}
          id={question.id}
          words={question.words}
          status={askedStatus(question)}
          color={question.answer?.isYes ? 'good' : question.answer ? 'faint' : 'wait'}
        />
      ))}
    </Screen>
  );
}

type RowProps = { id: string; words: string; status: string; color: 'good' | 'wait' | 'faint' };

function Row({ id, words, status, color }: RowProps) {
  return (
    <Link href={{ pathname: '/questions/[id]', params: { id } }} asChild>
      <Pressable style={styles.row}>
        <View style={[styles.dot, { backgroundColor: colors[color] }]} />
        <View style={styles.words}>
          <Words look="strong">{words}</Words>
          <Words look="soft">{status}</Words>
        </View>
      </Pressable>
    </Link>
  );
}

function unsentStatus({ kind }: Unsent['state']): string {
  switch (kind) {
    case 'sending':
      return 'On its way';
    case 'offline':
      return 'Saved. No answer yet';
    case 'needsDetail':
      return 'One more thing is missing';
    case 'refused':
      return 'This did not work';
  }
}

function askedStatus({ answer }: LiveQuestion): string {
  if (!answer) {
    return 'Waits for an answer';
  }
  return answer.isYes ? 'Yes' : 'No';
}

const styles = StyleSheet.create({
  title: { marginBottom: 14, marginTop: 8 },
  row: { flexDirection: 'row', gap: 16, paddingVertical: 14 },
  dot: { borderRadius: 5, height: 10, marginTop: 8, width: 10 },
  words: { flex: 1, gap: 2 },
});
