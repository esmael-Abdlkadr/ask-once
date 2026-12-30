import { WaitingQuestions } from '../decision/waiting-questions';
import { BackHeader } from '../ui/header';
import { Screen } from '../ui/screen';

export default function Waiting() {
  return (
    <Screen header={<BackHeader />}>
      <WaitingQuestions />
    </Screen>
  );
}
