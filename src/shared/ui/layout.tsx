import { router, useSegments } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useRefreshOnFocus } from '@/shared/lib/query';
import { useTheme } from '@/shared/lib/theme';

import { Icon } from './icon';
import { Image } from './image';
import { KeyboardAwareScrollView, KeyboardFooter, useBottomGap, useKeyboardDrop } from './keyboard';
import { uiMessages } from './messages';
import { Text } from './text';

const INPUT_GAP = 16;
const CTA_GAP = 12;

const COLUMN = 'w-full max-w-content self-center';

export function Column({ children }: { children: ReactNode }) {
  return <View className={COLUMN}>{children}</View>;
}

type ScreenProps = {
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  contentClassName?: string;
  onRefresh?: () => Promise<unknown>;
  children: ReactNode;
};

export function Screen({
  header,
  footer,
  scroll = true,
  contentClassName,
  onRefresh,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  useRefreshOnFocus();
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const { ref, onLayout, gap } = useBottomGap();
  const [footerHeight, setFooterHeight] = useState(0);
  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }
    : undefined;
  const inTabs = (useSegments() as string[]).includes('(tabs)');
  const bottomInset = inTabs || footer ? 0 : insets.bottom;
  const body = cn(COLUMN, 'px-4 pb-10', contentClassName);
  const bodyStyle = bottomInset ? { paddingBottom: 40 + bottomInset } : undefined;
  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      {!!header && <Column>{header}</Column>}
      <View ref={ref} onLayout={onLayout} className="flex-1">
        {scroll ? (
          <KeyboardAwareScrollView
            bottomOffset={footerHeight + INPUT_GAP}
            extraKeyboardSpace={-gap}
            className="flex-1"
            contentContainerClassName={body}
            contentContainerStyle={bodyStyle}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            refreshControl={
              refresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={refresh}
                  tintColor={colors.text3}
                  colors={[colors.accent]}
                  progressBackgroundColor={colors.card}
                />
              ) : undefined
            }>
            {children}
          </KeyboardAwareScrollView>
        ) : (
          <View className={cn('flex-1', body)} style={bodyStyle}>
            {children}
          </View>
        )}
        {!!footer && (
          <KeyboardFooter gap={gap} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
            <Column>{footer}</Column>
          </KeyboardFooter>
        )}
      </View>
    </View>
  );
}

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { type, font } = useTheme();
  const t = useT(uiMessages);
  const v = size === 'lg' ? type.title : type.head;
  return (
    <View
      className="flex-row items-center gap-1.5"
      accessibilityRole="header"
      accessibilityLabel={t.appName}>
      <Image source={brandImages.mascot} className={size === 'lg' ? 'size-10' : 'size-8'} />
      <Text
        variant={size === 'lg' ? 'title' : 'head'}
        style={[font('extrabold'), { letterSpacing: v.fontSize * -0.05 }]}>
        {t.appName}
      </Text>
    </View>
  );
}

type BrandHeaderProps = {
  unread?: number;
  onPressBell?: () => void;
  right?: ReactNode;
};

export function BrandHeader({ unread = 0, onPressBell, right }: BrandHeaderProps) {
  const t = useT(uiMessages);
  return (
    <View className="h-14 flex-row items-center justify-between px-5">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t.home}
        onPress={() => router.navigate('/')}
        hitSlop={8}
        className="active:opacity-70">
        <Logo />
      </Pressable>
      <View className="-mr-2 flex-row items-center gap-1">
        {right}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? t.bellUnread(unread) : t.bell}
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

export function AppBar({ title, onBack, right }: AppBarProps) {
  const t = useT(uiMessages);
  return (
    <View className="h-14 flex-row items-center px-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.back}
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

export function BottomCTA({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const rest = Math.max(insets.bottom, CTA_GAP) + CTA_GAP;
  const drop = useKeyboardDrop(rest - CTA_GAP);
  return (
    <Animated.View style={[{ paddingBottom: rest }, drop]}>
      <View className="gap-2 bg-page px-5 pt-3">{children}</View>
    </Animated.View>
  );
}
