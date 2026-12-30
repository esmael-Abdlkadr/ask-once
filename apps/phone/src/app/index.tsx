import { Redirect } from 'expo-router';
import { useSession } from '../api/session';
import { AskScreen } from '../ask/ask-screen';
import { WaitingQuestions } from '../decision/waiting-questions';
import { HomeHeader } from '../ui/header';
import { Screen } from '../ui/screen';
import { TasksLink } from '../ui/tasks-link';

export default function Home() {
  const session = useSession();
  if (!session) {
    return <Redirect href="/join" />;
  }
  if (session.member.role === 'worker') {
    return <AskScreen />;
  }
  return (
    <Screen header={<HomeHeader />}>
      <WaitingQuestions />
      <TasksLink />
    </Screen>
  );
}
