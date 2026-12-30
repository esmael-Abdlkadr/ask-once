import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Speech } from '../speech/use-speech';
import { Silk } from '../ui/silk';
import { colors, sideSpace } from '../ui/theme';
import { usePageWidth } from '../ui/use-page-width';

const waveHeight = 170;
const buttonSize = 104;

export function HoldButton({ speech }: { speech: Speech }) {
  const width = usePageWidth();
  const [size] = useState(() => new Animated.Value(0.72));
  const { isListening } = speech;

  useEffect(() => {
    if (!isListening) {
      Animated.spring(size, { toValue: 0.72, useNativeDriver: true }).start();
      return;
    }
    const grow = Animated.timing(size, { toValue: 1.12, duration: 520, useNativeDriver: true });
    const shrink = Animated.timing(size, { toValue: 0.86, duration: 520, useNativeDriver: true });
    const breathing = Animated.loop(Animated.sequence([grow, shrink]));
    breathing.start();
    return () => {
      breathing.stop();
    };
  }, [isListening, size]);

  return (
    <View style={styles.area}>
      <Animated.View style={[styles.wave, { transform: [{ scaleY: size }] }]}>
        <Silk seed={42} width={width / 2 + 40} height={waveHeight} color="wait" />
        <View style={styles.secondHalf}>
          <Silk seed={8} width={width / 2 + 40} height={waveHeight} color="wait" />
        </View>
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isListening ? 'Let go to ask' : 'Hold to ask'}
        onPressIn={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          void speech.start();
        }}
        onPressOut={speech.stop}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={colors.paper}>
          <Path
            d="M12 2a3.5 3.5 0 0 1 3.5 3.5V11a3.5 3.5 0 0 1-7 0V5.5A3.5 3.5 0 0 1 12 2Z"
            strokeWidth={1.5}
          />
          <Path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" strokeLinecap="round" strokeWidth={1.5} />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    alignItems: 'center',
    height: waveHeight,
    justifyContent: 'center',
    marginHorizontal: -sideSpace,
    overflow: 'hidden',
  },
  wave: { flexDirection: 'row', position: 'absolute' },
  secondHalf: { marginLeft: -80 },
  button: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: buttonSize / 2,
    height: buttonSize,
    justifyContent: 'center',
    userSelect: 'none',
    width: buttonSize,
  },
  pressed: { transform: [{ scale: 0.95 }] },
});
