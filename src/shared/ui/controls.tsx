import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { spring } from '@/shared/config';
import { cn } from '@/shared/lib/cn';

import { Icon, type IconName } from './icon';
import { PressableScale } from './motion';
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
  children: string;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
  tone?: CtaTone;
  className?: string;
};

export function Cta({ children, icon, onPress, disabled, tone = 'accent', className }: CtaProps) {
  const grow = /(^|\s)flex-1(?=\s|$)/.test(className ?? '');
  const face = className?.replace(/(^|\s)flex-1(?=\s|$)/g, '').trim();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.97}
      wrapStyle={grow ? { flex: 1, minWidth: 0 } : { alignSelf: 'stretch' }}
      className={cn(
        'h-[52px] flex-row items-center justify-center gap-1.5 rounded-cta',
        !grow && 'w-full',
        CTA_BG[tone],
        disabled && 'opacity-35',
        face,
      )}>
      {icon && <Icon name={icon} size={20} className={CTA_ICON[tone]} />}
      <Text weight="semibold" tone={CTA_LABEL[tone]} numberOfLines={1}>
        {children}
      </Text>
    </PressableScale>
  );
}

type CallButtonProps = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  tone?: CtaTone;
  on?: boolean;
  disabled?: boolean;
};

export function CallButton({ icon, label, onPress, tone = 'fill', on, disabled }: CallButtonProps) {
  return (
    <View className="w-20 items-center gap-2">
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, selected: on }}
        onPress={onPress}
        disabled={disabled}
        scaleTo={0.94}
        className={cn(
          'size-[72px] items-center justify-center rounded-chip',
          on ? 'bg-chip-on' : CTA_BG[tone],
          disabled && 'opacity-35',
        )}>
        <Icon name={icon} size={28} className={on ? 'text-on-accent' : CTA_ICON[tone]} />
      </PressableScale>
      <Text variant="sub" weight="medium" tone="text2" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type MiniBtnProps = {
  children: string;
  icon?: IconName;
  onPress?: () => void;
  active?: boolean;
};

export function MiniBtn({ children, icon, onPress, active }: MiniBtnProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.94}
      hitSlop={4}
      className={cn(
        'h-9 flex-row items-center justify-center gap-1 rounded-inset px-3 active:opacity-70',
        active ? 'bg-accent-soft' : 'bg-fill',
      )}>
      {icon && (
        <Icon name={icon} size={16} className={active ? 'text-accent-ink' : 'text-text-2'} />
      )}
      <Text variant="sub" weight="medium" tone={active ? 'accentInk' : 'text2'}>
        {children}
      </Text>
    </PressableScale>
  );
}

type PillProps = {
  on: boolean;
  onPress: () => void;
  children: string;
  size?: 'sm' | 'md';
  fill?: boolean;
};

export function Pill({ on, onPress, children, size = 'sm', fill }: PillProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      scaleTo={0.93}
      wrapStyle={fill ? { flex: 1 } : undefined}
      className={cn(
        'shrink-0 items-center justify-center rounded-chip',
        fill && 'w-full px-1',
        !fill && (size === 'md' ? 'h-10 px-4' : 'h-8 px-3.5'),
        fill && (size === 'md' ? 'h-10' : 'h-8'),
        on ? 'bg-chip-on' : 'border border-hairline',
      )}>
      <Text
        variant={size === 'md' ? 'body' : 'sub'}
        weight="medium"
        tone={on ? 'onAccent' : 'text2'}>
        {children}
      </Text>
    </PressableScale>
  );
}

type Option<T extends string> = readonly [T, string];

type ChipsProps<T extends string> = {
  items: readonly Option<T>[];
  value: T;
  onChange: (v: T) => void;
};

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

type CheckProps = { on: boolean; onPress: () => void; label: string; disabled?: boolean };

export function Check({ on, onPress, label, disabled }: CheckProps) {
  return (
    <PressableScale
      accessibilityRole="checkbox"
      scaleTo={0.85}
      accessibilityState={{ checked: on, disabled }}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      className={cn(
        'size-6 items-center justify-center rounded-chip',
        on ? 'bg-accent' : 'border-2 border-control',
        disabled && 'opacity-35',
      )}>
      {on && <Icon name="checkThick" size={16} className="text-on-accent" />}
    </PressableScale>
  );
}

type ToggleProps = { on: boolean; onChange: () => void; label: string };

export function Toggle({ on, onChange, label }: ToggleProps) {
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(on ? 20 : 0, spring.snap) }],
  }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onChange}
      className={cn('h-[30px] w-[50px] rounded-chip p-[3px]', on ? 'bg-accent' : 'bg-control')}>
      <Animated.View style={thumb}>
        {/* ds-ok: 토글 손잡이 입체감 (TDS 원형) */}
        <View className="size-6 rounded-chip bg-on-accent shadow-sm" />
      </Animated.View>
    </Pressable>
  );
}

type ProgressProps = {
  value: number;
  className?: string;
};

export function Progress({ value, className }: ProgressProps) {
  const pct = Math.min(100, Math.max(0, value * 100));
  const bar = useAnimatedStyle(() => ({
    width: withTiming(`${pct}%`, { duration: 360, easing: Easing.out(Easing.cubic) }),
  }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      className={cn('h-1.5 overflow-hidden rounded-chip bg-fill', className)}>
      <Animated.View style={[{ height: '100%' }, bar]}>
        <View className="h-full rounded-chip bg-accent" />
      </Animated.View>
    </View>
  );
}
