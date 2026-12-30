import { useRouter } from 'expo-router';
import { useMyTasks } from '../api/queries';
import { Button } from './button';

export function TasksLink() {
  const router = useRouter();
  const tasks = useMyTasks().data ?? [];
  const toDo = tasks.filter(({ doneAt }) => doneAt === null).length;
  if (tasks.length === 0) {
    return null;
  }
  return (
    <Button
      look="quiet"
      onPress={() => {
        router.push('/tasks');
      }}
    >
      {`Your tasks (${toDo})`}
    </Button>
  );
}
