import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient as Fade, Rect, Stop } from 'react-native-svg'; // ds-ok: 실제 전화처럼 보이는 통화 화면 배경

import { useLightStatusBar } from '@/shared/lib/status-bar';
import { Icon, PressableScale, Text, type IconName } from '@/shared/ui';

const FG = '#FFFFFF'; // ds-ok: 어두운 통화 배경 위 글자는 테마와 상관없이 흰색
const FG_SOFT = 'rgba(255,255,255,0.72)'; // ds-ok: 통화 화면 보조 글자
const GLASS = 'rgba(255,255,255,0.18)'; // ds-ok: 실제 전화의 반투명 원형 버튼
const ACCEPT = '#34C759'; // ds-ok: 실제 전화의 초록 응답 버튼
const DECLINE = '#FF3B30'; // ds-ok: 실제 전화의 빨간 거절·종료 버튼
const BG_STOPS = ['#4A3560', '#2A1F38', '#120E18'] as const; // ds-ok: 실제 전화 화면의 보라 그라데이션
const ICON_ON = '#1C1626'; // ds-ok: 켜진 버튼(흰 바탕) 위 아이콘

type Tone = 'glass' | 'accept' | 'decline';

const BG: Record<Tone, string> = { glass: GLASS, accept: ACCEPT, decline: DECLINE };

export function PhoneBackdrop({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  return (
    <View className="flex-1" style={{ backgroundColor: BG_STOPS[2] }}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Fade id="call-bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={BG_STOPS[0]} />
            <Stop offset="0.55" stopColor={BG_STOPS[1]} />
            <Stop offset="1" stopColor={BG_STOPS[2]} />
          </Fade>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#call-bg)" />
      </Svg>
      <View
        className="w-full max-w-md flex-1 self-center"
        style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32 }}>
        {children}
      </View>
    </View>
  );
}

export function PhoneText({
  children,
  size = 'body',
  soft,
}: {
  children: ReactNode;
  size?: 'name' | 'body' | 'sub';
  soft?: boolean;
}) {
  const color = soft ? FG_SOFT : FG;
  if (size === 'name')
    return (
      <Text
        variant="display" // ds-ok: 실제 전화처럼 이름을 크게 보여줌
        weight="medium"
        numberOfLines={1}
        adjustsFontSizeToFit
        className="px-6 text-center"
        style={{ color, fontSize: 38, lineHeight: 48 }}>
        {children}
      </Text>
    );
  return (
    <Text variant={size} weight="medium" className="text-center" style={{ color }}>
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
  tone = 'glass',
  on,
  disabled,
  hangUp,
}: PhoneButtonProps) {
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
          className="size-[76px] items-center justify-center rounded-chip"
          style={{ backgroundColor: on ? FG : BG[tone] }}>
          <View style={hangUp ? { transform: [{ rotate: '135deg' }] } : undefined}>
            <Icon name={icon} size={32} color={on ? ICON_ON : FG} />
          </View>
        </View>
      </PressableScale>
      <PhoneText size="sub">{label}</PhoneText>
    </View>
  );
}

const TAP_MS = 350;

export function PhoneTalkButton({
  label,
  hint,
  talking,
  disabled,
  onStart,
  onStop,
}: {
  label: string;
  hint: string;
  talking: boolean;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  const pressedAt = useRef(0);
  const latched = useRef(false);
  const stopOnRelease = useRef(false);
  const toggle = () => {
    if (talking) {
      latched.current = false;
      onStop();
    } else {
      latched.current = true;
      onStart();
    }
  };
  return (
    <View className="items-center gap-3" style={{ opacity: disabled ? 0.4 : 1 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ disabled, selected: talking }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && toggle()}
        disabled={disabled}
        scaleTo={0.94}
        onPressIn={() => {
          if (latched.current) {
            stopOnRelease.current = true;
            return;
          }
          pressedAt.current = Date.now();
          onStart();
        }}
        onPressOut={() => {
          if (stopOnRelease.current) {
            stopOnRelease.current = false;
            latched.current = false;
            onStop();
            return;
          }
          if (Date.now() - pressedAt.current < TAP_MS) latched.current = true;
          else onStop();
        }}
        className="rounded-chip">
        <View
          className="size-[112px] items-center justify-center rounded-chip"
          style={{ backgroundColor: talking ? FG : GLASS }}>
          <Icon name="microphone" size={44} color={talking ? ICON_ON : FG} />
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
      <View
        className="h-10 flex-row items-center gap-2 rounded-chip px-4"
        style={{ backgroundColor: GLASS }}>
        <Text
          variant="sub"
          weight="medium"
          numberOfLines={1}
          className="shrink"
          style={{ color: FG }}>
          {label}
        </Text>
        <Icon name="chevronRight" size={18} color={FG} />
      </View>
    </PressableScale>
  );
}

export function PhoneChip({
  label,
  on,
  disabled,
  onPress,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }}
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.95}
      className="rounded-chip">
      <View
        className="h-10 flex-row items-center gap-2 rounded-chip px-4"
        style={{ backgroundColor: on ? FG : GLASS, opacity: disabled ? 0.4 : 1 }}>
        <Icon name="microphone" size={18} color={on ? ICON_ON : FG} />
        <Text variant="sub" weight="medium" style={{ color: on ? ICON_ON : FG }}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}
