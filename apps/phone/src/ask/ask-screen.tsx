import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useMyQuestions, useWaiting } from '../api/queries';
import { outbox, useUnsent } from '../outbox/outbox';
import { useSpeech } from '../speech/use-speech';
import { Button } from '../ui/button';
import { HomeHeader } from '../ui/header';
import { Screen } from '../ui/screen';
import { TasksLink } from '../ui/tasks-link';
import { colors, fonts } from '../ui/theme';
import { Words } from '../ui/words';
import { HoldButton } from './hold-button';

const shortestQuestion = 3;

export function AskScreen() {
  const router = useRouter();
  const [typed, setTyped] = useState('');
  const [hasFocus, setHasFocus] = useState(false);
  const speech = useSpeech(ask);
  const waiting = useWaiting().data?.length ?? 0;
  const mine = (useMyQuestions().data?.length ?? 0) + useUnsent().length;
  const question = typed.trim();
  const isTyping = hasFocus || question !== '';

  function ask(words: string) {
    if (words.length < shortestQuestion) {
      return;
    }
    const id = Crypto.randomUUID();
    void outbox.put({ id, words });
    setTyped('');
    router.push({ pathname: '/questions/[id]', params: { id } });
  }

  return (
    <Screen header={<HomeHeader />}>
      <View style={styles.words}>
        <Words look="spoken" style={[styles.center, !speech.words && styles.hint]}>
          {speech.words || (speech.isListening ? 'I am listening…' : 'What do you\nwant to ask?')}
        </Words>
      </View>
      {!isTyping && (
        <>
          <HoldButton speech={speech} />
          <Words look="large" style={styles.center}>
            {speech.isListening ? 'Let go to ask.' : 'Hold to ask.'}
          </Words>
        </>
      )}
      {speech.problem && (
        <Words look="problem" style={styles.center}>
          {speech.problem}
        </Words>
      )}
      <View style={styles.type}>
        <TextInput
          accessibilityLabel="Type your question"
          maxLength={400}
          onBlur={() => {
            setHasFocus(false);
          }}
          onChangeText={setTyped}
          onFocus={() => {
            setHasFocus(true);
          }}
          onSubmitEditing={({ nativeEvent }) => {
            ask(nativeEvent.text.trim());
          }}
          placeholder="Or type it here"
          placeholderTextColor={colors.faint}
          returnKeyType="send"
          style={styles.input}
          value={typed}
        />
        {isTyping && (
          <Button
            isDisabled={question.length < shortestQuestion}
            onPress={() => {
              ask(question);
            }}
          >
            Ask
          </Button>
        )}
      </View>
      <View style={styles.links}>
        <TasksLink />
        {waiting > 0 && (
          <Button
            look="quiet"
            onPress={() => {
              router.push('/waiting');
            }}
          >
            {waiting === 1 ? '1 question waits for you' : `${waiting} questions wait for you`}
          </Button>
        )}
        {mine > 0 && (
          <Button
            look="quiet"
            onPress={() => {
              router.push('/mine');
            }}
          >
            {`Your questions (${mine})`}
          </Button>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  words: { flex: 1, justifyContent: 'center', minHeight: 150, paddingVertical: 16 },
  center: { textAlign: 'center' },
  hint: { color: colors.faint },
  type: { gap: 14, marginTop: 28 },
  input: {
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    color: colors.ink,
    fontFamily: fonts.regular,
    fontSize: 18,
    height: 52,
    letterSpacing: 0,
  },
  links: { marginTop: 8 },
});
