import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space } from '@/shared/config';
import { useTheme, useThemeColors } from '@/shared/lib/theme';

import { Cta } from './controls';
import { Icon, type IconName } from './icon';
import { Illust, type IllustName } from './illust';
import { Text, TextOrNode } from './text';

type BannerProps = {
  icon: IconName;
  title: string;
  sub: string;
  onPress?: () => void;
};

/** 한 줄 배너: 솔리드 아이콘 + 제목 + 강조 부제 + 셰브론 */
export function Banner({ icon, title, sub, onPress }: BannerProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Icon name={icon} size={24} />
      <View style={styles.flex}>
        <Text weight="medium" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="meta" weight="medium" tone="accent" numberOfLines={1} style={styles.mt05}>
          {sub}
        </Text>
      </View>
      <Icon name="chevronRight" size={20} color={colors.textOff} />
    </Pressable>
  );
}

type HeroProps = {
  date: string;
  /** 2~3줄. 줄바꿈은
   */
  title: string;
  art: ReactNode;
  cta: string;
  onCta: () => void;
  children?: ReactNode;
};

/** 히어로: 날짜 → 제목 → 일러스트 → 전체 폭 CTA */
export function Hero({ date, title, art, cta, onCta, children }: HeroProps) {
  const colors = useThemeColors();
  return (
    <View style={[styles.hero, { backgroundColor: colors.card }]}>
      <Text variant="meta" tone="text3">
        {date}
      </Text>
      <Text variant="title" style={styles.mt2}>
        {title}
      </Text>
      <View style={styles.heroArt}>{art}</View>
      {children}
      <Cta onPress={onCta} style={styles.mt4}>
        {cta}
      </Cta>
    </View>
  );
}

type TileProps = {
  art: ReactNode;
  label?: string;
  title: string;
  date?: string;
  onPress?: () => void;
  onMore?: () => void;
  moreIcon?: IconName;
  moreLabel?: string;
  badge?: ReactNode;
  dim?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 타일: 일러스트 → 라벨 → 이름 → 날짜, 오른쪽 위 …. 폭은 TileGrid가 정한다 */
export function Tile({
  art,
  label,
  title,
  date,
  onPress,
  onMore,
  moreIcon = 'moreHorizontal',
  moreLabel = '더보기',
  badge,
  dim,
  style,
}: TileProps) {
  const { colors, type } = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: colors.card, opacity: dim ? 0.5 : 1 }, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.tileBody, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={styles.tileArt}>{art}</View>
        {!!label && (
          <Text variant="meta" tone="text3" style={styles.mt3}>
            {label}
          </Text>
        )}
        <Text
          variant="sub"
          weight="medium"
          numberOfLines={2}
          style={[styles.mt05, { minHeight: type.sub.lineHeight * 2 }]}>
          {title}
        </Text>
        {!!date && (
          <Text variant="meta" tone="text3" style={styles.mt3}>
            {date}
          </Text>
        )}
      </Pressable>
      {onMore && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={moreLabel}
          onPress={onMore}
          style={styles.tileMore}>
          <Icon name={moreIcon} size={20} color={colors.text3} />
        </Pressable>
      )}
      {!!badge && <View style={styles.tileBadge}>{badge}</View>}
    </View>
  );
}

/** 2열 타일 그리드. 칸 폭을 정하므로 Tile은 여기 안에 둔다 */
export function TileGrid({ children }: { children: ReactNode }) {
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={styles.cell}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function ListCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useThemeColors();
  return <View style={[styles.list, { backgroundColor: colors.card }, style]}>{children}</View>;
}

type RowProps = {
  left?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  /** 첫 행이 아니면 위에 구분선 */
  divider?: boolean;
};

export function Row({ left, title, sub, right, onPress, divider }: RowProps) {
  const colors = useThemeColors();
  const content = (
    <>
      {left}
      <View style={styles.flex}>
        <TextOrNode weight="medium">{title}</TextOrNode>
        {!!sub && (
          <TextOrNode variant="sub" tone="text2" style={styles.mt05}>
            {sub}
          </TextOrNode>
        )}
      </View>
      {right}
    </>
  );
  const rowStyle = [styles.row, divider && { borderTopWidth: 1, borderTopColor: colors.divider }];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && { backgroundColor: colors.inset }]}>
      {content}
    </Pressable>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="head" accessibilityRole="header">
        {children}
      </Text>
      {action}
    </View>
  );
}

type StepCardProps = {
  art: IllustName;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** 단계 카드: 온보딩·가입·인터뷰·촬영 공용. 일러스트 → 제목 → 설명 → 카드 안 조작 */
export function StepCard({ art, title, sub, children, style }: StepCardProps) {
  const colors = useThemeColors();
  return (
    <View style={[styles.step, { backgroundColor: colors.card }, style]}>
      <View style={styles.center}>
        <Illust name={art} size={96} glow />
      </View>
      <Text variant="title" style={styles.mt2}>
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text2" style={styles.mt1}>
          {sub}
        </Text>
      )}
      {!!children && <View style={styles.mt5}>{children}</View>}
    </View>
  );
}

/** 카드 안 안내 상자 */
export function Note({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.note, { backgroundColor: colors.inset }, style]}>
      <TextOrNode variant="sub" tone="text2">
        {children}
      </TextOrNode>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center' },
  mt05: { marginTop: space[0.5] },
  mt1: { marginTop: space[1] },
  mt2: { marginTop: space[2] },
  mt3: { marginTop: space[3] },
  mt4: { marginTop: space[4] },
  mt5: { marginTop: space[5] },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    borderRadius: radius.card,
    paddingHorizontal: space[5],
    paddingVertical: space[4],
  },
  hero: {
    borderRadius: radius.card,
    paddingHorizontal: space[5],
    paddingBottom: space[5],
    paddingTop: space[6],
  },
  heroArt: { alignItems: 'center', paddingTop: space[6], paddingBottom: space[2] },
  tile: { borderRadius: radius.tile },
  tileBody: { paddingHorizontal: space[4], paddingBottom: space[4], paddingTop: space[5] },
  tileArt: { height: 96, alignItems: 'center', justifyContent: 'center' },
  tileMore: {
    position: 'absolute',
    right: space[1.5],
    top: space[1.5],
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadge: { position: 'absolute', left: space[3], top: space[3] },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space[2.5],
  },
  cell: { width: '48.5%' },
  list: { overflow: 'hidden', borderRadius: radius.card },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3.5],
    paddingHorizontal: space[5],
    paddingVertical: space[4],
  },
  section: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space[1],
    paddingBottom: space[3],
    paddingTop: space[8],
  },
  step: {
    borderRadius: radius.card,
    paddingHorizontal: space[5],
    paddingBottom: space[6],
    paddingTop: space[4],
  },
  note: {
    borderRadius: radius.inset,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
});
