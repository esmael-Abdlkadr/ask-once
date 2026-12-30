import { StyleSheet, Text, type TextProps } from 'react-native';
import { colors, fonts } from './theme';

type WordsProps = TextProps & { look?: keyof typeof looks };

export function Words({ look = 'body', style, ...props }: WordsProps) {
  return <Text {...props} style={[looks[look], style]} />;
}

const looks = StyleSheet.create({
  title: {
    color: colors.ink,
    fontFamily: fonts.strong,
    fontSize: 38,
    letterSpacing: -1.5,
    lineHeight: 43,
  },
  spoken: {
    color: colors.ink,
    fontFamily: fonts.light,
    fontSize: 37,
    letterSpacing: -1.3,
    lineHeight: 45,
  },
  large: {
    color: colors.ink,
    fontFamily: fonts.regular,
    fontSize: 24,
    letterSpacing: -0.6,
    lineHeight: 31,
  },
  body: { color: colors.ink, fontFamily: fonts.regular, fontSize: 18, lineHeight: 26 },
  strong: { color: colors.ink, fontFamily: fonts.medium, fontSize: 18, lineHeight: 26 },
  soft: { color: colors.soft, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  small: { color: colors.soft, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  problem: { color: colors.waitInk, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
});
