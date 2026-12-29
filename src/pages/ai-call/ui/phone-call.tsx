import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient as Fade, Rect, Stop } from 'react-native-svg'; // ds-ok: 통화 화면 배경 (브랜드 색 → 테마 배경)

import { Colors } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useLightStatusBar } from '@/shared/lib/status-bar';
import { useThemeColors } from '@/shared/lib/theme';
import { Icon, PressableScale, Text, type IconName, type TextTone } from '@/shared/ui';

const ACCEPT = '#34C759'; // ds-ok: 실제 전화의 초록 응답 버튼
const DECLINE = '#FF3B30'; // ds-ok: 실제 전화의 빨간 거절·종료 버튼
const BRAND = Colors.light.accent;

const AVATAR_MAX = 180;
const AVATAR_MIN = 48;
const AVATAR_GAP = 12;
const COMPACT_HEIGHT = 760;

type Tone = 'plain' | 'accept' | 'decline';

const useCompact = () => useWindowDimensions().height < COMPACT_HEIGHT;

export function PhoneBackdrop({
  top,
  avatar,
  children,
}: {
  top: ReactNode;
  avatar: (size: number) => ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [slotHeight, setSlotHeight] = useState(0);
  useLightStatusBar();
  const size = Math.round(Math.min(AVATAR_MAX, Math.max(AVATAR_MIN, slotHeight - AVATAR_GAP * 2)));
  return (
    <View className="flex-1 bg-page">
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Fade id="call-bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={BRAND} />
            <Stop offset="1" stopColor={colors.page} />
          </Fade>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#call-bg)" />
      </Svg>
      <View
        className="w-full max-w-md flex-1 self-center"
        style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
        <View accessibilityLiveRegion="polite" className="items-center gap-1 px-6">
          {top}
        </View>
        <View
          className="flex-1 items-center justify-center"
          style={{ minHeight: AVATAR_MIN + AVATAR_GAP * 2 }}
          onLayout={(e) => setSlotHeight(e.nativeEvent.layout.height)}>
          {slotHeight > 0 && avatar(size)}
        </View>
        {children}
      </View>
    </View>
  );
}

export function PhoneText({
  children,
  size = 'sub',
  tone = 'text1',
}: {
  children: ReactNode;
  size?: 'name' | 'sub';
  tone?: TextTone;
}) {
  if (size === 'name')
    return (
      <Text
        variant="display" // ds-ok: 실제 전화처럼 이름을 크게 보여줌
        weight="medium"
        tone={tone}
        numberOfLines={1}
        adjustsFontSizeToFit
        className="text-center"
        style={{ fontSize: 38, lineHeight: 48 }}>
        {children}
      </Text>
    );
  return (
    <Text variant={size} weight="medium" tone={tone} className="text-center">
      {children}
    </Text>
  );
}

type PhoneButtonProps = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  tone?: Tone;
  on?: boolean;
  disabled?: boolean;
  hangUp?: boolean;
};

export function PhoneButton({
  icon,
  label,
  onPress,
  tone = 'plain',
  on,
  disabled,
  hangUp,
}: PhoneButtonProps) {
  const size = useCompact() ? 60 : 76;
  const fill = tone === 'accept' ? ACCEPT : tone === 'decline' ? DECLINE : undefined;
  return (
    <View className="w-24 items-center gap-2" style={{ opacity: disabled ? 0.4 : 1 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, selected: on }}
        onPress={onPress}
        disabled={disabled}
        scaleTo={0.92}
        className="rounded-chip">
        <View
          className={cn('items-center justify-center rounded-chip', on ? 'bg-accent' : 'bg-card')}
          style={[{ width: size, height: size }, !!fill && { backgroundColor: fill }]}>
          <View style={hangUp ? { transform: [{ rotate: '135deg' }] } : undefined}>
            <Icon
              name={icon}
              size={size === 60 ? 26 : 32}
              className={on || fill ? 'text-on-accent' : 'text-text-1'}
            />
          </View>
        </View>
      </PressableScale>
      <PhoneText size="sub">{label}</PhoneText>
    </View>
  );
}

export function PhoneLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      scaleTo={0.95}
      className="max-w-full rounded-chip">
      <View className="h-10 flex-row items-center gap-2 rounded-chip bg-card px-4">
        <Text variant="sub" weight="medium" numberOfLines={1} className="shrink">
          {label}
        </Text>
        <Icon name="chevronRight" size={18} className="text-text-3" />
      </View>
    </PressableScale>
  );
}
