import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { cn } from '@/shared/lib/cn';

import { Icon, type IconName } from './icon';
import { Text, type TextTone } from './text';

type CtaTone = 'accent' | 'fill' | 'danger';

const CTA_BG: Record<CtaTone, string> = {
  accent: 'bg-accent active:bg-accent-press',
  fill: 'bg-muted active:opacity-70',
  danger: 'bg-muted active:opacity-70',
};
const CTA_LABEL: Record<CtaTone, TextTone> = {
  accent: 'onAccent',
  fill: 'text1',
  danger: 'danger',
};
const CTA_ICON: Record<CtaTone, string> = {
  accent: 'text-on-accent',
  fill: 'text-text-1',
  danger: 'text-danger',
};

type CtaProps = {
  /** 라벨은 문자열만. 아이콘은 icon으로 */
  children: string;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
  /** accent = 주 행동 하나, fill = 보조, danger = 되돌릴 수 없는 행동 (빨강은 글자에만) */
  tone?: CtaTone;
  className?: string;
};

/** 전체 폭 버튼 */
export function Cta({ children, icon, onPress, disabled, tone = 'accent', className }: CtaProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      className={cn(
        'h-[52px] w-full flex-row items-center justify-center gap-1.5 rounded-cta',
        CTA_BG[tone],
        disabled && 'opacity-35',
        className,
      )}>
      {icon && <Icon name={icon} size={20} className={CTA_ICON[tone]} />}
      <Text weight="semibold" tone={CTA_LABEL[tone]}>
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
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(
        'h-9 flex-row items-center justify-center gap-1 rounded-inset px-3 active:opacity-60',
        active ? 'bg-accent-soft' : 'bg-fill',
      )}>
      {icon && (
        <Icon name={icon} size={16} className={active ? 'text-accent-ink' : 'text-text-2'} />
      )}
      <Text variant="sub" weight="medium" tone={active ? 'accentInk' : 'text2'}>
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
export function Pill({ on, onPress, children, size = 'sm' }: PillProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={cn(
        'shrink-0 items-center justify-center rounded-chip',
        size === 'md' ? 'h-10 px-4' : 'h-8 px-3.5',
        on ? 'bg-chip-on' : 'border border-hairline',
      )}>
      <Text
        variant={size === 'md' ? 'body' : 'sub'}
        weight="medium"
        tone={on ? 'onAccent' : 'text2'}>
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
      className="grow-0"
      contentContainerClassName="gap-2 px-5 py-4">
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
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      className={cn(
        'size-6 items-center justify-center rounded-chip',
        on ? 'bg-accent' : 'border-2 border-control',
      )}>
      {on && <Icon name="checkThick" size={16} className="text-on-accent" />}
    </Pressable>
  );
}

type ToggleProps = { on: boolean; onChange: () => void; label: string };

export function Toggle({ on, onChange, label }: ToggleProps) {
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(on ? 20 : 0, { duration: 160 }) }],
  }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onChange}
      className={cn('h-[30px] w-[50px] rounded-chip p-[3px]', on ? 'bg-accent' : 'bg-control')}>
      <Animated.View style={thumb}>
        {/* ds-ok: 토글 손잡이는 모드와 상관없이 흰색 + 입체감 (TDS 원형) */}
        <View className="size-6 rounded-chip bg-white shadow-sm" />
      </Animated.View>
    </Pressable>
  );
}

type ProgressProps = {
  /** 0~1 */
  value: number;
  className?: string;
};

export function Progress({ value, className }: ProgressProps) {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      className={cn('h-1.5 overflow-hidden rounded-chip bg-fill', className)}>
      <View className="h-full rounded-chip bg-accent" style={{ width: `${pct}%` }} />
    </View>
  );
}
