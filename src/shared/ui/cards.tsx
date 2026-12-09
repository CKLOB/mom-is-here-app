import { Children, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';

import { Cta } from './controls';
import { Icon, type IconName } from './icon';
import { Illust, type IllustName } from './illust';
import { PressableScale, usePressScale } from './motion';
import { Text, TextOrNode } from './text';

type BannerProps = {
  icon: IconName;
  title: string;
  sub: string;
  onPress?: () => void;
};

/** 한 줄 배너: 솔리드 아이콘 + 제목 + 강조 부제 + 셰브론 */
export function Banner({ icon, title, sub, onPress }: BannerProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.98}
      className="flex-row items-center gap-4 rounded-card bg-card px-5 py-4">
      <Icon name={icon} size={24} />
      <View className="min-w-0 flex-1">
        <Text weight="medium" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="meta" weight="medium" tone="accent" numberOfLines={1} className="mt-0.5">
          {sub}
        </Text>
      </View>
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </PressableScale>
  );
}

type HeroProps = {
  date: string;
  /** 2~3줄. 줄바꿈은 \n */
  title: string;
  art: ReactNode;
  cta: string;
  onCta: () => void;
  children?: ReactNode;
};

/** 히어로: 날짜 → 제목 → 일러스트 → 전체 폭 CTA */
export function Hero({ date, title, art, cta, onCta, children }: HeroProps) {
  return (
    <View className="rounded-card bg-card px-5 pb-5 pt-6">
      <Text variant="meta" tone="text3">
        {date}
      </Text>
      <Text variant="title" className="mt-2">
        {title}
      </Text>
      <View className="items-center pb-2 pt-6">{art}</View>
      {children}
      <Cta onPress={onCta} className="mt-4">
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
}: TileProps) {
  const { type } = useTheme();
  const press = usePressScale(0.96);
  return (
    <Animated.View style={press.style}>
      <View className={cn('rounded-tile bg-card', dim && 'opacity-50')}>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          className="px-4 pb-4 pt-5">
          <View className="h-24 items-center justify-center">{art}</View>
          {!!label && (
            <Text variant="meta" tone="text3" className="mt-3">
              {label}
            </Text>
          )}
          {/* 한 줄 제목도 두 줄 높이를 차지해 타일 높이를 맞춘다 */}
          <Text
            variant="sub"
            weight="medium"
            numberOfLines={2}
            className="mt-0.5"
            style={{ minHeight: type.sub.lineHeight * 2 }}>
            {title}
          </Text>
          {!!date && (
            <Text variant="meta" tone="text3" className="mt-3">
              {date}
            </Text>
          )}
        </Pressable>
        {onMore && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={moreLabel}
            onPress={onMore}
            hitSlop={4}
            className="absolute right-1 top-1 size-11 items-center justify-center rounded-chip active:bg-inset">
            <Icon name={moreIcon} size={20} className="text-text-3" />
          </Pressable>
        )}
        {!!badge && <View className="absolute left-3 top-3">{badge}</View>}
      </View>
    </Animated.View>
  );
}

/** 2열 타일 그리드. 칸 폭을 정하므로 Tile은 여기 안에 둔다 */
export function TileGrid({ children }: { children: ReactNode }) {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-2.5">
      {Children.toArray(children).map((child, i) => (
        <View key={i} className="w-[48.5%]">
          {child}
        </View>
      ))}
    </View>
  );
}

export function ListCard({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn('overflow-hidden rounded-card bg-card', className)}>{children}</View>;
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
  const content = (
    <>
      {left}
      <View className="min-w-0 flex-1">
        <TextOrNode weight="medium">{title}</TextOrNode>
        {!!sub && (
          <TextOrNode variant="sub" tone="text2" className="mt-0.5">
            {sub}
          </TextOrNode>
        )}
      </View>
      {right}
    </>
  );
  const rowClass = cn(
    'flex-row items-center gap-3.5 px-5 py-4',
    divider && 'border-t border-divider',
  );
  if (!onPress) return <View className={rowClass}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(rowClass, 'active:bg-inset')}>
      {content}
    </Pressable>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View className="flex-row items-end justify-between px-1 pb-3 pt-8">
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
  className?: string;
};

/** 단계 카드: 온보딩·가입·인터뷰·촬영 공용. 일러스트 → 제목 → 설명 → 카드 안 조작 */
export function StepCard({ art, title, sub, children, className }: StepCardProps) {
  return (
    <View className={cn('rounded-card bg-card px-5 pb-6 pt-4', className)}>
      <View className="items-center">
        <Illust name={art} size={96} glow />
      </View>
      <Text variant="title" className="mt-2">
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text2" className="mt-1">
          {sub}
        </Text>
      )}
      {!!children && <View className="mt-5">{children}</View>}
    </View>
  );
}

/** 카드 안 안내 상자 */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={cn('rounded-inset bg-inset px-4 py-3', className)}>
      <TextOrNode variant="sub" tone="text2">
        {children}
      </TextOrNode>
    </View>
  );
}
