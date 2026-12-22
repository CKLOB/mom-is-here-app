import { useEffect, type ReactNode } from 'react';
import { View, type DimensionValue } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';

import { Cta } from './controls';
import { Icon } from './icon';
import { Illust, type IllustName } from './illust';
import { uiMessages } from './messages';
import { Text } from './text';

type EmptyStateProps = {
  art: IllustName;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export function EmptyState({ art, title, sub, children, className }: EmptyStateProps) {
  return (
    <View className={cn('items-center rounded-card bg-card px-6 pb-6 pt-8', className)}>
      <Illust name={art} size={96} glow />
      <Text variant="head" className="mt-4 text-center">
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text2" className="mt-1.5 text-center">
          {sub}
        </Text>
      )}
      {!!children && <View className="mt-5 w-full gap-2">{children}</View>}
    </View>
  );
}

type ErrorStateProps = { title?: string; sub?: string; onRetry: () => void };

export function ErrorState({ title, sub, onRetry }: ErrorStateProps) {
  const t = useT(uiMessages);
  return (
    <View className="items-center rounded-card bg-card px-6 pb-6 pt-8">
      <View className="size-16 items-center justify-center rounded-chip bg-fill">
        <Icon name="flag" size={30} className="text-text-3" />
      </View>
      <Text variant="head" className="mt-4 text-center">
        {title ?? t.errorTitle}
      </Text>
      <Text variant="sub" tone="text2" className="mt-1.5 text-center">
        {sub ?? t.errorSub}
      </Text>
      <Cta tone="fill" onPress={onRetry} className="mt-5">
        {t.retry}
      </Cta>
    </View>
  );
}

type BlockProps = { w: DimensionValue; h: number; round?: boolean; className?: string };

function Block({ w, h, round, className }: BlockProps) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, { duration: 1000 }), -1, true);
  }, [opacity]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={anim}>
      <View
        className={cn('bg-muted', round ? 'rounded-chip' : 'rounded-inset', className)}
        style={{ width: w, height: h }}
      />
    </Animated.View>
  );
}

export function Skeleton({ variant = 'feed' }: { variant?: 'feed' | 'tiles' | 'list' }) {
  const t = useT(uiMessages);
  return (
    <View className="gap-3" accessibilityLabel={t.loading} accessibilityState={{ busy: true }}>
      {variant !== 'tiles' && (
        <View className="rounded-card bg-card p-5">
          <Block w={96} h={12} />
          <Block w="75%" h={20} className="mt-3" />
          <Block w="50%" h={20} className="mt-2" />
          {variant === 'feed' && <Block w={96} h={96} round className="mt-6 self-center" />}
          <Block w="100%" h={52} className="mt-6" />
        </View>
      )}
      {variant === 'tiles' ? (
        <View className="flex-row flex-wrap justify-between gap-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="w-[48.5%] rounded-tile bg-card px-4 pb-4 pt-5">
              <Block w={80} h={80} round className="self-center" />
              <Block w={48} h={12} className="mt-4" />
              <Block w="100%" h={16} className="mt-2" />
              <Block w={64} h={12} className="mt-4" />
            </View>
          ))}
        </View>
      ) : (
        <View className="overflow-hidden rounded-card bg-card">
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              className={cn(
                'flex-row items-center gap-3.5 px-5 py-4',
                i > 0 && 'border-t border-divider',
              )}>
              <Block w={24} h={24} round />
              <View className="flex-1">
                <Block w="66%" h={16} />
                <Block w="33%" h={12} className="mt-2" />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
