import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useJoin } from '../api/queries';
import { outbox } from '../outbox/outbox';
import { Button } from '../ui/button';
import { Screen } from '../ui/screen';
import { Silk } from '../ui/silk';
import { colors, fonts, sideSpace } from '../ui/theme';
import { Words } from '../ui/words';
import { usePageWidth } from '../ui/use-page-width';

const codeLength = 8;

export default function JoinPage() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <Join key={code ?? ''} scanned={code ?? ''} />;
}

function Join({ scanned }: { scanned: string }) {
  const router = useRouter();
  const width = usePageWidth();
  const join = useJoin();
  const [typed, setTyped] = useState(scanned);
  const code = typed.replaceAll(/[^a-z0-9]/gi, '').toUpperCase();

  async function open() {
    await join.mutateAsync(code);
    await outbox.clear();
    router.dismissTo('/');
  }

  return (
    <Screen>
      <View style={styles.page}>
        <Silk seed={42} width={width - sideSpace * 2} height={120} color="wait" />
        <Words look="title">Ask Once</Words>
        <Words look="large">Type the code from your boss.</Words>
        <TextInput
          accessibilityLabel="Your code"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={codeLength + 1}
          onChangeText={setTyped}
          placeholder="ABCD 2345"
          placeholderTextColor={colors.faint}
          style={styles.code}
          value={typed}
        />
        {join.error && <Words look="problem">{join.error.message}</Words>}
        <Button
          isDisabled={code.length !== codeLength || join.isPending}
          onPress={() => {
            open().catch(() => undefined);
          }}
        >
          Open
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: 18, justifyContent: 'center' },
  code: {
    borderBottomColor: colors.ink,
    borderBottomWidth: 1,
    color: colors.ink,
    fontFamily: fonts.light,
    fontSize: 36,
    height: 66,
    letterSpacing: 3,
    marginBottom: 10,
  },
});
