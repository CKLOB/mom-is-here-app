import { useEffect, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radius, size, space } from '@/shared/config';
import { useThemeColors } from '@/shared/lib/theme';

import { Cta } from './controls';
import { Icon } from './icon';
import { Illust, type IllustName } from './illust';
import { Text } from './text';

type EmptyStateProps = {
  art: IllustName;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** 빈 상태: 일러스트 → 제목 → 설명 → 행동 */
export function EmptyState({ art, title, sub, children, style }: EmptyStateProps) {
  const colors = useThemeColors();
  return (
    <View style={[styles.box, { backgroundColor: colors.card }, style]}>
      <Illust name={art} size={96} glow />
      <Text variant="head" style={[styles.center, styles.mt4]}>
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text2" style={[styles.center, styles.mt15]}>
          {sub}
        </Text>
      )}
      {!!children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

type ErrorStateProps = { title?: string; sub?: string; onRetry: () => void };

/** 오류 상태: 무엇이 안 됐는지 + 다시 시도 */
export function ErrorState({
  title = '연결이 잠깐 끊겼어요',
  sub = '인터넷 연결을 확인하고 다시 시도해 주세요.',
  onRetry,
}: ErrorStateProps) {
  const colors = useThemeColors();
  return (
    <View style={[styles.box, { backgroundColor: colors.card }]}>
      <View style={[styles.errIcon, { backgroundColor: colors.fill }]}>
        <Icon name="flag" size={30} color={colors.text3} />
      </View>
      <Text variant="head" style={[styles.center, styles.mt4]}>
        {title}
      </Text>
      <Text variant="sub" tone="text2" style={[styles.center, styles.mt15]}>
        {sub}
      </Text>
      <Cta tone="fill" onPress={onRetry} style={styles.mt5}>
        다시 시도
      </Cta>
    </View>
  );
}

function Block({
  w,
  h,
  r = radius.inset,
  style,
}: {
  w: DimensionValue;
  h: number;
  r?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useThemeColors();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, { duration: 1000 }), -1, true);
  }, [opacity]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[{ width: w, height: h, borderRadius: r, backgroundColor: colors.muted }, anim, style]}
    />
  );
}

/** 불러오는 중: 실제 배치와 같은 모양의 회색 블록 */
export function Skeleton({ variant = 'feed' }: { variant?: 'feed' | 'tiles' | 'list' }) {
  const colors = useThemeColors();
  const card = { backgroundColor: colors.card };
  return (
    <View style={styles.stack} accessibilityLabel="불러오는 중" accessibilityState={{ busy: true }}>
      {variant !== 'tiles' && (
        <View style={[styles.skCard, card]}>
          <Block w={96} h={12} />
          <Block w="75%" h={20} style={styles.mt3} />
          <Block w="50%" h={20} style={styles.mt2} />
          {variant === 'feed' && <Block w={96} h={96} r={radius.chip} style={styles.skArt} />}
          <Block w="100%" h={size.control} style={styles.mt6} />
        </View>
      )}
      {variant === 'tiles' ? (
        <View style={styles.skGrid}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.skTile, card]}>
              <Block w={80} h={80} r={radius.chip} style={styles.selfCenter} />
              <Block w={48} h={12} style={styles.mt4} />
              <Block w="100%" h={16} style={styles.mt2} />
              <Block w={64} h={12} style={styles.mt4} />
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.skList, card]}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.skRow,
                i > 0 && { borderTopWidth: 1, borderTopColor: colors.divider },
              ]}>
              <Block w={24} h={24} r={radius.chip} />
              <View style={styles.flex}>
                <Block w="66%" h={16} />
                <Block w="33%" h={12} style={styles.mt2} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  selfCenter: { alignSelf: 'center' },
  mt15: { marginTop: space[1.5] },
  mt2: { marginTop: space[2] },
  mt3: { marginTop: space[3] },
  mt4: { marginTop: space[4] },
  mt5: { marginTop: space[5] },
  mt6: { marginTop: space[6] },
  box: {
    alignItems: 'center',
    borderRadius: radius.card,
    paddingHorizontal: space[6],
    paddingBottom: space[6],
    paddingTop: space[8],
  },
  actions: { marginTop: space[5], width: '100%', gap: space[2] },
  errIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { gap: space[3] },
  skCard: { borderRadius: radius.card, padding: space[5] },
  skArt: { alignSelf: 'center', marginTop: space[6] },
  skList: { borderRadius: radius.card, overflow: 'hidden' },
  skRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3.5],
    paddingHorizontal: space[5],
    paddingVertical: space[4],
  },
  skGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space[2.5],
  },
  skTile: {
    width: '48.5%',
    borderRadius: radius.tile,
    paddingHorizontal: space[4],
    paddingBottom: space[4],
    paddingTop: space[5],
  },
});
