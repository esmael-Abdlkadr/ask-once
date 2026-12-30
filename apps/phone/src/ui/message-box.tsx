import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fonts } from './theme';
import { Words } from './words';

type MessageBoxProps = { label: string; words: string; onChange?: (words: string) => void };

export function MessageBox({ label, words, onChange }: MessageBoxProps) {
  return (
    <View style={styles.box}>
      <Words look="small">{label}</Words>
      {onChange ? (
        <TextInput
          accessibilityLabel={label}
          maxLength={600}
          multiline
          onChangeText={onChange}
          scrollEnabled={false}
          style={styles.words}
          value={words}
        />
      ) : (
        <Words>{words}</Words>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.mist, borderRadius: 18, gap: 4, padding: 18 },
  words: {
    color: colors.ink,
    fontFamily: fonts.regular,
    fontSize: 18,
    lineHeight: 26,
    padding: 0,
  },
});
