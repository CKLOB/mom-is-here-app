import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { gutter, radius, size, space } from '@/shared/config';
import { useThemeColors } from '@/shared/lib/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

type CtaTone = 'accent' | 'fill' | 'danger';

type CtaProps = {
  /** 라벨은 문자열만. 아이콘은 icon으로 */
  children: string;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
  /** accent = 주 행동 하나, fill = 보조, danger = 되돌릴 수 없는 행동 (빨강은 글자에만) */
  tone?: CtaTone;
  style?: StyleProp<ViewStyle>;
};

/** 전체 폭 버튼 */
export function Cta({ children, icon, onPress, disabled, tone = 'accent', style }: CtaProps) {
  const colors = useThemeColors();
  const label = tone === 'accent' ? 'onAccent' : tone === 'danger' ? 'danger' : 'text1';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.cta,
        {
          backgroundColor:
            tone === 'accent' ? (pressed ? colors.accentPress : colors.accent) : colors.muted,
          opacity: disabled ? 0.35 : pressed && tone !== 'accent' ? 0.7 : 1,
        },
        style,
      ]}>
      {icon && <Icon name={icon} size={20} color={colors[label]} />}
      <Text weight="semibold" tone={label}>
        {children}
      </Text>
    </Pressable>
  );
}

type MiniBtnProps = {
  children: string;
  icon?: IconName;
  onPress?: () => void;
  active?: boolean;
};

/** 작은 보조 버튼 (카드 안) */
export function MiniBtn({ children, icon, onPress, active }: MiniBtnProps) {
  const tone = active ? 'accentInk' : 'text2';
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.mini,
        { backgroundColor: active ? colors.accentSoft : colors.fill, opacity: pressed ? 0.6 : 1 },
      ]}>
      {icon && <Icon name={icon} size={16} color={colors[tone]} />}
      <Text variant="sub" weight="medium" tone={tone}>
        {children}
      </Text>
    </Pressable>
  );
}

type PillProps = {
  on: boolean;
  onPress: () => void;
  children: string;
  size?: 'sm' | 'md';
};

/** 알약 선택 칩 하나: 선택 = 진한 채움, 나머지 = 1px 외곽선 */
export function Pill({ on, onPress, children, size: s = 'sm' }: PillProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        styles.pill,
        s === 'md' ? styles.pillMd : styles.pillSm,
        on ? { backgroundColor: colors.chipOn } : { borderWidth: 1, borderColor: colors.hairline },
      ]}>
      <Text variant={s === 'md' ? 'body' : 'sub'} weight="medium" tone={on ? 'onAccent' : 'text2'}>
        {children}
      </Text>
    </Pressable>
  );
}

type Option<T extends string> = readonly [T, string];

type ChipsProps<T extends string> = {
  items: readonly Option<T>[];
  value: T;
  onChange: (v: T) => void;
};

/** 가로로 넘기는 칩 줄. 좌우 여백이 화면 폭 기준이라 Screen의 header에 둔다 */
export function Chips<T extends string>({ items, value, onChange }: ChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      style={styles.chipsScroll}>
      {items.map(([k, l]) => (
        <Pill key={k} on={value === k} onPress={() => onChange(k)}>
          {l}
        </Pill>
      ))}
    </ScrollView>
  );
}

type CheckProps = { on: boolean; onPress: () => void; label: string };

export function Check({ on, onPress, label }: CheckProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={[
        styles.check,
        on ? { backgroundColor: colors.accent } : { borderWidth: 2, borderColor: colors.control },
      ]}>
      {on && <Icon name="checkThick" size={16} color={colors.onAccent} />}
    </Pressable>
  );
}

type ToggleProps = { on: boolean; onChange: () => void; label: string };

export function Toggle({ on, onChange, label }: ToggleProps) {
  const colors = useThemeColors();
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(on ? 20 : 0, { duration: 160 }) }],
  }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onChange}
      style={[styles.toggle, { backgroundColor: on ? colors.accent : colors.control }]}>
      <Animated.View style={[styles.thumb, thumb]} />
    </Pressable>
  );
}

type ProgressProps = {
  /** 0~1 */
  value: number;
  style?: StyleProp<ViewStyle>;
};

export function Progress({ value, style }: ProgressProps) {
  const colors = useThemeColors();
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.progress, { backgroundColor: colors.fill }, style]}>
      <View style={[styles.progressBar, { width: `${pct}%`, backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  cta: {
    height: size.control,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1.5],
    borderRadius: radius.cta,
  },
  mini: {
    height: size.mini,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    borderRadius: radius.inset,
    paddingHorizontal: space[3],
  },
  pill: {
    flexShrink: 0,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSm: { height: size.chip, paddingHorizontal: space[3.5] },
  pillMd: { height: size.chipMd, paddingHorizontal: space[4] },
  chipsScroll: { flexGrow: 0 },
  chips: { gap: space[2], paddingHorizontal: gutter, paddingVertical: space[4] },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: radius.chip,
    padding: 3,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: radius.chip,
    backgroundColor: '#ffffff', // ds-ok: 토글 손잡이는 모드와 상관없이 흰색
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.15)', // ds-ok: 토글 손잡이 입체감 (TDS 원형)
  },
  progress: { height: 6, overflow: 'hidden', borderRadius: radius.chip },
  progressBar: { height: '100%', borderRadius: radius.chip },
});
