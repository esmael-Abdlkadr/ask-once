import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSession } from '../api/session';
import { colors, fonts, sideSpace } from './theme';
import { Words } from './words';

export function HomeHeader() {
  const router = useRouter();
  const name = useSession()?.member.name;
  return (
    <View style={styles.header}>
      <Words style={styles.logo}>Ask Once</Words>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`You are ${name ?? ''}. Change person`}
        hitSlop={12}
        onPress={() => {
          router.push('/join');
        }}
      >
        <Words look="soft">{name}</Words>
      </Pressable>
    </View>
  );
}

export function BackHeader() {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={16}
        onPress={() => {
          router.dismissTo('/');
        }}
      >
        <Svg width={26} height={26} fill="none" stroke={colors.ink} strokeWidth={1.9}>
          <Path d="M21 13H5m7-7-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 56,
    justifyContent: 'space-between',
    paddingHorizontal: sideSpace,
  },
  logo: { fontFamily: fonts.strong, fontSize: 24, letterSpacing: -0.9, lineHeight: 30 },
});
