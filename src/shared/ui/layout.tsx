import { router, useSegments } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';

import { Icon } from './icon';
import { Image } from './image';
import { KeyboardAvoid, useKeyboard } from './motion';
import { Text } from './text';

type ScreenProps = {
  /** 스크롤 밖 상단 고정 (BrandHeader + TopTabs, AppBar) */
  header?: ReactNode;
  /** 스크롤 밖 하단 고정 (BottomCTA) */
  footer?: ReactNode;
  /** false면 본문을 스크롤하지 않는다 */
  scroll?: boolean;
  /** 본문 여백. 기본: 좌우 16, 아래 40 */
  contentClassName?: string;
  /** false면 키보드를 피하지 않는다. 기본: 키보드가 올라오는 만큼 본문과 footer를 같은 프레임에 올린다 */
  avoidKeyboard?: boolean;
  children: ReactNode;
};

/** 화면 바탕: page 면 + 위쪽 안전 영역 + 고정 헤더/푸터 */
export function Screen({
  header,
  footer,
  scroll = true,
  contentClassName,
  avoidKeyboard = true,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  // 탭 화면은 탭 바가, footer가 있으면 footer가 아래 안전 영역을 맡는다. 그 밖의 화면은 내비게이션 바에 가리지 않게 띄운다
  const inTabs = (useSegments() as string[]).includes('(tabs)');
  const bottomInset = inTabs || footer ? 0 : insets.bottom;
  const body = cn('px-4 pb-10', contentClassName);
  const bodyStyle = bottomInset ? { paddingBottom: 40 + bottomInset } : undefined;
  const main = (
    <>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={body}
          contentContainerStyle={bodyStyle}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          {children}
        </ScrollView>
      ) : (
        <View className={cn('flex-1', body)} style={bodyStyle}>
          {children}
        </View>
      )}
      {footer}
    </>
  );
  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      {header}
      {avoidKeyboard ? <KeyboardAvoid>{main}</KeyboardAvoid> : main}
    </View>
  );
}

/** 브랜드 로고: 엄마 캐릭터 + 워드마크 */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { type, font } = useTheme();
  const v = size === 'lg' ? type.title : type.head;
  return (
    <View
      className="flex-row items-center gap-1.5"
      accessibilityRole="header"
      accessibilityLabel="엄마왔다">
      <Image source={brandImages.mascot} className={size === 'lg' ? 'size-10' : 'size-8'} />
      <Text
        variant={size === 'lg' ? 'title' : 'head'}
        style={[font('extrabold'), { letterSpacing: v.fontSize * -0.05 }]}>
        엄마왔다
      </Text>
    </View>
  );
}

type BrandHeaderProps = {
  /** 안 읽은 알림 수 (0이면 점 없음) */
  unread?: number;
  onPressBell?: () => void;
  right?: ReactNode;
};

/** 메인 탭 헤더: 워드마크 + 알림 (페이지 제목 없음) */
export function BrandHeader({ unread = 0, onPressBell, right }: BrandHeaderProps) {
  return (
    <View className="h-14 flex-row items-center justify-between px-5">
      {/* 로고를 누르면 홈(생활 탭)으로 */}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="홈으로"
        onPress={() => router.navigate('/')}
        hitSlop={8}
        className="active:opacity-70">
        <Logo />
      </Pressable>
      <View className="-mr-2 flex-row items-center gap-1">
        {right}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `알림 ${unread}개 안 읽음` : '알림'}
          onPress={onPressBell}
          className="size-11 items-center justify-center">
          <Icon name="bellFill" size={24} className="text-text-off" />
          {unread > 0 && (
            <View className="absolute right-3 top-3 size-1.5 rounded-chip bg-accent" />
          )}
        </Pressable>
      </View>
    </View>
  );
}

type TopTabsProps<T extends string> = {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
};

/** 상단 탭: 왼쪽 정렬 글자 탭, 선택만 진하게 + 글자 폭 밑줄. 좌우 여백이 화면 폭 기준이라 Screen의 header에 둔다 */
export function TopTabs<T extends string>({ items, value, onChange }: TopTabsProps<T>) {
  return (
    <View className="flex-row gap-5 px-5" accessibilityRole="tablist">
      {items.map(([k, l]) => {
        const on = value === k;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            className="h-11 justify-center">
            <Text variant="head" tone={on ? 'text1' : 'textOff'}>
              {l}
            </Text>
            {on && (
              <View className="absolute inset-x-0 bottom-1 h-[2.5px] rounded-chip bg-text-1" />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

type AppBarProps = {
  title?: string;
  onBack: () => void;
  right?: ReactNode;
};

/** 상세 화면 앱바: 뒤로 + 제목 + 오른쪽 행동 */
export function AppBar({ title, onBack, right }: AppBarProps) {
  return (
    <View className="h-14 flex-row items-center px-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="뒤로"
        onPress={onBack}
        className="size-11 items-center justify-center">
        <Icon name="chevronLeft" size={24} />
      </Pressable>
      <Text variant="head" numberOfLines={1} className="min-w-0 flex-1" accessibilityRole="header">
        {title}
      </Text>
      <View className="flex-row items-center pr-2">{right}</View>
    </View>
  );
}

/**
 * 화면 아래 고정 버튼 영역. Screen의 footer에 둔다.
 * 키보드가 올라오면 Screen이 같이 올려 주고, 여기서는 홈 인디케이터 여백을 키보드 높이만큼 줄여
 * 버튼이 키보드 바로 위(12)에 붙는다. 버튼 여러 개는 8 간격으로 쌓인다.
 */
export function BottomCTA({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboard();
  const rest = Math.max(insets.bottom, 12) + 12;
  const anim = useAnimatedStyle(() => ({
    paddingBottom: Math.max(12, rest - kb.height.get()),
  }));
  return (
    <Animated.View style={anim}>
      <View className="gap-2 bg-page px-5 pt-3">{children}</View>
    </Animated.View>
  );
}
