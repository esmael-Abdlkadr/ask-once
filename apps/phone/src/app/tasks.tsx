import { groupOf, type Company, type Task } from '@ask-once/contract';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useCompany, useFinishTask, useMyTasks } from '../api/queries';
import { dates } from '../ui/dates';
import { BackHeader } from '../ui/header';
import { Screen } from '../ui/screen';
import { colors } from '../ui/theme';
import { Words } from '../ui/words';

export default function Tasks() {
  const company = useCompany().data;
  const tasks = useMyTasks();
  const isEmpty = tasks.data?.length === 0;
  return (
    <Screen header={<BackHeader />}>
      <Words look="title" style={styles.title}>
        Your tasks
      </Words>
      {tasks.error && <Words look="problem">{tasks.error.message}</Words>}
      {isEmpty && <Words look="soft">Nothing to do.</Words>}
      {company &&
        tasks.data?.map((task) => (
          <Row key={task.id} company={company} task={task} now={tasks.dataUpdatedAt} />
        ))}
    </Screen>
  );
}

type RowProps = { company: Company; task: Task; now: number };

function Row({ company, task, now }: RowProps) {
  const { id, words, dueAt, customerId } = task;
  const finish = useFinishTask();
  const { clock, day } = dates(company.timeZone);
  const group = groupOf(task, now, company.timeZone);
  const isDone = group === 'done';
  const customer = company.customers.find((one) => one.id === customerId)?.name;
  const when = `${group === 'today' ? 'Today' : day(dueAt)}, ${clock(dueAt)}`;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={words}
      aria-checked={isDone}
      disabled={finish.isPending}
      onPress={() => {
        finish.mutate({ id, isDone: !isDone });
      }}
      style={styles.row}
    >
      <View style={[styles.circle, isDone && styles.done]}>
        <Svg width={18} height={18} fill="none" stroke={colors.paper} strokeWidth={2.4}>
          <Path d="m4 9.5 3.5 3.5L14 5.5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={styles.words}>
        <Words look="strong" style={isDone && styles.finished}>
          {words}
        </Words>
        <Words look="soft" style={group === 'late' && styles.late}>
          {[when, customer].filter(Boolean).join(' · ')}
        </Words>
        {finish.error && <Words look="problem">{finish.error.message}</Words>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 14, marginTop: 8 },
  row: { flexDirection: 'row', gap: 16, paddingVertical: 14 },
  circle: {
    alignItems: 'center',
    borderColor: colors.faint,
    borderRadius: 16,
    borderWidth: 1.6,
    height: 32,
    justifyContent: 'center',
    marginTop: 2,
    width: 32,
  },
  done: { backgroundColor: colors.good, borderColor: colors.good },
  finished: { color: colors.faint, textDecorationLine: 'line-through' },
  late: { color: colors.waitInk },
  words: { flex: 1, gap: 2 },
});
