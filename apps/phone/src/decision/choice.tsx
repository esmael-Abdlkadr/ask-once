import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../ui/theme';
import { Words } from '../ui/words';

type ChoiceProps = { isChosen: boolean; children: string; onChoose: () => void };

export function Choice({ isChosen, children, onChoose }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isChosen }}
      onPress={onChoose}
      style={[styles.choice, isChosen && styles.chosen]}
    >
      <View style={styles.circle}>{isChosen && <View style={styles.dot} />}</View>
      <Words>{children}</Words>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 14,
    minHeight: 54,
    paddingHorizontal: 16,
  },
  chosen: { backgroundColor: colors.mist },
  circle: {
    alignItems: 'center',
    borderColor: colors.ink,
    borderRadius: 12,
    borderWidth: 1.5,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  dot: { backgroundColor: colors.ink, borderRadius: 6.5, height: 13, width: 13 },
});
