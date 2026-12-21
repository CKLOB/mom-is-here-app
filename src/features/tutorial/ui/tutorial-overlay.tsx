import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/entities/demo';
import { brandImages, motion } from '@/shared/config';
import { useTheme } from '@/shared/lib/theme';
import { Cta, Image, Text } from '@/shared/ui';

import { STEPS } from '../model/steps';
import { useTutorial, type Rect } from '../model/use-tutorial';

// 어두운 면 조각의 공통 스타일 (위치는 구멍에서 계산한 값이라 style로 둔다)
const FILL = { position: 'absolute' } as const;
const PAD = 6;
const TAIL = 14;

/**
 * 가입을 마친 뒤 처음 홈에 들어오면 엄마가 탭을 하나씩 짚어 준다.
 * 화면을 살짝 어둡게 하고 가리키는 탭 버튼만 밝게 남겨, 직접 눌러 보게 한다.
 * 밝은 구멍은 터치가 그대로 아래 탭 버튼에 닿고, 나머지는 막는다.
 */
export function TutorialOverlay() {
  const pending = useStore((s) => s.tutorialPending);
  const set = useStore((s) => s.set);
  const { step: index, rects, next, reset } = useTutorial();
  const { colors, cssVars } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  if (!pending) return null;

  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const target = step.tab ? rects[step.tab] : undefined;
  const hole: Rect | undefined = target && {
    x: target.x - PAD,
    y: target.y - PAD,
    width: target.width + PAD * 2,
    height: target.height + PAD * 2,
  };

  const close = () => {
    set({ tutorialPending: false });
    reset();
    router.navigate('/');
  };
  const dim = { backgroundColor: colors.scrim };

  return (
    <View style={[StyleSheet.absoluteFill, cssVars]} pointerEvents="box-none">
      {/* 어두운 면: 구멍 둘레 네 칸. 구멍은 비워 둬서 아래 탭 버튼이 눌린다 */}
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
        className="absolute inset-x-0 px-4"
        style={
          hole
            ? { bottom: H - hole.y + TAIL }
            : { bottom: 0, top: 0, justifyContent: 'center', paddingBottom: insets.bottom }
        }>
        <Animated.View key={index} entering={FadeInDown.duration(motion.rise)}>
          <View className="rounded-card bg-card px-5 pb-5 pt-5">
            <View className="flex-row items-center gap-3">
              <View className="size-12 items-center justify-center overflow-hidden rounded-chip bg-accent-soft">
                <Image source={brandImages.mascot} style={{ width: 44, height: 44 }} />
              </View>
              <View className="min-w-0 flex-1">
                <Text variant="head">{step.title}</Text>
                <Text variant="meta" tone="text3">
                  {index + 1} / {STEPS.length}
                </Text>
              </View>
              {!last && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="튜토리얼 건너뛰기"
                  onPress={close}
                  hitSlop={10}
                  className="h-9 justify-center px-2 active:opacity-60">
                  <Text variant="sub" tone="text3">
                    건너뛰기
                  </Text>
                </Pressable>
              )}
            </View>
            <Text className="mt-3">{step.body}</Text>
            {/* 탭을 직접 눌러야 하는 단계는 버튼 없이 안내만 */}
            {!step.tap && (
              <Cta className="mt-4" onPress={() => (last ? close() : next())}>
                {last ? '시작할게요' : index === 0 ? '좋아요' : '다음'}
              </Cta>
            )}
            {/* 말풍선 꼬리: 밝은 탭 버튼을 아래에서 가리킨다 */}
            {hole && (
              <View
                className="absolute size-3.5 rotate-45 bg-card"
                style={{ bottom: -TAIL / 2 + 1, left: hole.x + hole.width / 2 - 16 - TAIL / 2 }}
              />
            )}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
