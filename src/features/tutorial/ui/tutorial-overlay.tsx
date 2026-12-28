import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/entities/demo';
import { brandImages, contentMax, motion } from '@/shared/config';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import { Cta, Image, Text } from '@/shared/ui';

import { STEPS } from '../model/steps';
import { useTutorial, type Rect } from '../model/use-tutorial';
import { messages } from './messages';

const FILL = { position: 'absolute' } as const;
const PAD = 6;
const TAIL = 14;
const EDGE = 16;

export function TutorialOverlay() {
  const pending = useStore((s) => s.tutorialPending);
  const set = useStore((s) => s.set);
  const { step: index, rects, next, reset } = useTutorial();
  const { colors, cssVars } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: H, width: W } = useWindowDimensions();
  const t = useT(messages);
  if (!pending) return null;

  const step = STEPS[index];
  const [title, body] = t.steps[index];
  const last = index === STEPS.length - 1;
  const target = step.tab ? rects[step.tab] : undefined;
  const hole: Rect | undefined = target && {
    x: target.x - PAD,
    y: target.y - PAD,
    width: target.width + PAD * 2,
    height: target.height + PAD * 2,
  };

  const cardWidth = Math.min(W - EDGE * 2, contentMax);
  const holeCenter = hole ? hole.x + hole.width / 2 : W / 2;
  const cardLeft = Math.min(Math.max(holeCenter - cardWidth / 2, EDGE), W - EDGE - cardWidth);

  const close = () => {
    set({ tutorialPending: false });
    reset();
    router.navigate('/');
  };
  const dim = { backgroundColor: colors.scrim };

  return (
    <View style={[StyleSheet.absoluteFill, cssVars]} pointerEvents="box-none">
      {hole ? (
        <>
          <View style={[FILL, dim, { left: 0, right: 0, top: 0, height: hole.y }]} />
          <View style={[FILL, dim, { left: 0, right: 0, top: hole.y + hole.height, bottom: 0 }]} />
          <View style={[FILL, dim, { left: 0, width: hole.x, top: hole.y, height: hole.height }]} />
          <View
            style={[
              FILL,
              dim,
              { left: hole.x + hole.width, right: 0, top: hole.y, height: hole.height },
            ]}
          />
        </>
      ) : (
        <Animated.View
          entering={FadeIn.duration(motion.rise)}
          style={[StyleSheet.absoluteFill, dim]}
        />
      )}

      <View
        pointerEvents="box-none"
        className="absolute"
        style={[
          { left: cardLeft, width: cardWidth },
          hole
            ? { bottom: H - hole.y + TAIL }
            : { bottom: 0, top: 0, justifyContent: 'center', paddingBottom: insets.bottom },
        ]}>
        <Animated.View key={index} entering={FadeInDown.duration(motion.rise)}>
          <View className="rounded-card bg-card px-5 pb-5 pt-5">
            <View className="flex-row items-center gap-3">
              <View className="size-12 items-center justify-center overflow-hidden rounded-chip bg-accent-soft">
                <Image source={brandImages.mascot} style={{ width: 44, height: 44 }} />
              </View>
              <View className="min-w-0 flex-1">
                <Text variant="head">{title}</Text>
                <Text variant="meta" tone="text3">
                  {index + 1} / {STEPS.length}
                </Text>
              </View>
              {!last && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.skipLabel}
                  onPress={close}
                  hitSlop={10}
                  className="h-9 justify-center px-2 active:opacity-60">
                  <Text variant="sub" tone="text3">
                    {t.skip}
                  </Text>
                </Pressable>
              )}
            </View>
            <Text className="mt-3">{body}</Text>
            {!step.tap && (
              <Cta className="mt-4" onPress={() => (last ? close() : next())}>
                {last ? t.start : index === 0 ? t.ok : t.next}
              </Cta>
            )}
            {hole && (
              <View
                className="absolute size-3.5 rotate-45 bg-card"
                style={{ bottom: -TAIL / 2 + 1, left: holeCenter - cardLeft - TAIL / 2 }}
              />
            )}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
