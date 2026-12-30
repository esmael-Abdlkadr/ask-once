import { Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from './theme';
import { Words } from './words';

type ButtonProps = {
  children: string;
  isDisabled?: boolean;
  look?: 'strong' | 'quiet';
  onPress: () => void;
};

export function Button({ children, isDisabled = false, look = 'strong', onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[look],
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      <Words style={look === 'strong' ? styles.strongWords : styles.quietWords}>{children}</Words>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  strong: { backgroundColor: colors.ink, borderRadius: 16, minHeight: 58 },
  quiet: { minHeight: 48 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  strongWords: { color: colors.paper, fontFamily: fonts.medium, fontSize: 18, textAlign: 'center' },
  quietWords: { color: colors.soft, textAlign: 'center' },
});
