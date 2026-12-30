import { draftMessage, type GivenAnswer, type LiveQuestion } from '@ask-once/contract';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useWriteMessage } from '../api/queries';
import { Button } from '../ui/button';
import { MessageBox } from '../ui/message-box';
import { Words } from '../ui/words';

type WriteToCustomerProps = {
  isExample: boolean;
  question: LiveQuestion;
  answer: GivenAnswer;
  customer: string;
};

export function WriteToCustomer({ isExample, question, answer, customer }: WriteToCustomerProps) {
  const write = useWriteMessage(question.id);
  const [words, setWords] = useState<string | null>(null);

  if (question.message) {
    return <MessageBox label={`Saved message to ${customer}`} words={question.message.words} />;
  }
  if (words === null) {
    return (
      <View style={styles.bottom}>
        <Button
          onPress={() => {
            const limit = answer.proof?.limit ?? question.limit;
            setWords(draftMessage({ amount: question.amount, limit }, customer, answer.isYes));
          }}
        >
          {`Write to ${customer}`}
        </Button>
      </View>
    );
  }
  return (
    <View style={styles.bottom}>
      <MessageBox label={`Message to ${customer}`} words={words} onChange={setWords} />
      {write.error && <Words look="problem">{write.error.message}</Words>}
      <Button
        isDisabled={write.isPending || words.trim() === ''}
        onPress={() => {
          write.mutate(words.trim());
        }}
      >
        Save the message
      </Button>
      <Words look="small" style={styles.center}>
        {isExample
          ? 'Example company. Nothing leaves this app.'
          : 'The message is saved. The owner looks at it and sends it.'}
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: { gap: 14, marginTop: 'auto' },
  center: { textAlign: 'center' },
});
