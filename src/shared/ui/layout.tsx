import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brandImages, gutter, size, space } from '@/shared/config';
import { useTheme, useThemeColors } from '@/shared/lib/theme';

import { Icon } from './icon';
import { Text } from './text';

type ScreenProps = {
  /** 스크롤 밖 상단 고정 (BrandHeader + TopTabs, AppBar) */
  header?: ReactNode;
  /** 스크롤 밖 하단 고정 (BottomCTA) */
  footer?: ReactNode;
  /** false면 본문을 스크롤하지 않는다 */
  scroll?: boolean;
  /** 본문 여백. 기본: 좌우 16, 아래 40 */
  contentStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** 화면 바탕: page 면 + 위쪽 안전 영역 + 고정 헤더/푸터 */
export function Screen({ header, footer, scroll = true, contentStyle, children }: ScreenProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const body = [styles.content, contentStyle];
  return (
    <View style={[styles.screen, { backgroundColor: colors.page, paddingTop: insets.top }]}>
      {header}
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, body]}>{children}</View>
      )}
      {footer}
    </View>
  );
}

/** 브랜드 로고: 엄마 캐릭터 + 워드마크 */
export function Logo({ size: s = 'md' }: { size?: 'md' | 'lg' }) {
  const { type, font } = useTheme();
  const v = s === 'lg' ? type.title : type.head;
  return (
    <View style={styles.logo} accessibilityRole="header" accessibilityLabel="엄마왔다">
      <Image source={brandImages.mascot} style={s === 'lg' ? styles.mascotLg : styles.mascot} />
      <Text
        variant={s === 'lg' ? 'title' : 'head'}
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
  const colors = useThemeColors();
  return (
    <View style={styles.header}>
      <Logo />
      <View style={styles.headerRight}>
        {right}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `알림 ${unread}개 안 읽음` : '알림'}
          onPress={onPressBell}
          style={styles.iconBtn}>
          <Icon name="bellFill" size={24} color={colors.textOff} />
          {unread > 0 && <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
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
  const colors = useThemeColors();
  return (
    <View style={styles.topTabs} accessibilityRole="tablist">
      {items.map(([k, l]) => {
        const on = value === k;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            style={styles.topTab}>
            <Text variant="head" tone={on ? 'text1' : 'textOff'}>
              {l}
            </Text>
            {on && <View style={[styles.underline, { backgroundColor: colors.text1 }]} />}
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
    <View style={styles.appBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="뒤로"
        onPress={onBack}
        style={styles.iconBtn}>
        <Icon name="chevronLeft" size={24} />
      </Pressable>
      <Text variant="head" numberOfLines={1} style={styles.flex} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.appBarRight}>{right}</View>
    </View>
  );
}

export function BottomCTA({ children }: { children: ReactNode }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bottom,
        {
          backgroundColor: colors.page,
          paddingBottom: Math.max(insets.bottom, space[3]) + space[3],
        },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  screen: { flex: 1 },
  content: { paddingHorizontal: space[4], paddingBottom: space[10] },
  logo: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  mascot: { width: 32, height: 32 },
  mascotLg: { width: 40, height: 40 },
  header: {
    height: size.header,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: gutter,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    marginRight: -space[2],
  },
  iconBtn: { width: size.hit, height: size.hit, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 12, top: 12, width: 6, height: 6, borderRadius: 3 },
  topTabs: { flexDirection: 'row', gap: space[5], paddingHorizontal: gutter },
  topTab: { height: size.topTab, justifyContent: 'center' },
  underline: { position: 'absolute', left: 0, right: 0, bottom: 4, height: 2.5, borderRadius: 2 },
  appBar: {
    height: size.header,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[1],
  },
  appBarRight: { flexDirection: 'row', alignItems: 'center', paddingRight: space[2] },
  bottom: { paddingHorizontal: gutter, paddingTop: space[3] },
});
