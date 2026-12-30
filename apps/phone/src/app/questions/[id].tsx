import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useCompany, useQuestion } from '../../api/queries';
import { useUnsent } from '../../outbox/outbox';
import { AskedQuestion } from '../../question/asked-question';
import { UnsentQuestion } from '../../question/unsent-question';
import { BackHeader } from '../../ui/header';
import { Screen } from '../../ui/screen';
import { Words } from '../../ui/words';

export default function QuestionPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const unsent = useUnsent().find(({ ask }) => ask.id === id);
  const company = useCompany();
  const question = useQuestion(id, !unsent);
  const problem = question.error ?? company.error;

  return (
    <Screen header={<BackHeader />}>
      <View style={styles.page}>
        {unsent && <UnsentQuestion unsent={unsent} />}
        {!unsent && company.data && question.data && (
          <AskedQuestion company={company.data} question={question.data} />
        )}
        {!unsent && !(company.data && question.data) && (
          <Words look="large">{problem?.message ?? 'One moment…'}</Words>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ page: { flex: 1, gap: 22, paddingTop: 16 } });
