import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { motion, spring } from '@/shared/config';
import { useTheme } from '@/shared/lib/theme';

import { Text } from './text';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /**
   * 끌어서 닫는 영역. all = 시트 어디서든 (기본), handle = 손잡이 줄만.
   * 시트 안에 세로 스크롤이 있으면 handle로 둔다.
   */
  dragArea?: 'all' | 'handle';
};

/** 이만큼(시트 높이 비율) 내리거나 빠르게 튕기면 닫힌다 */
const CLOSE_RATIO = 0.3;
const CLOSE_VELOCITY = 900;

/**
 * 바텀시트: 딤 + 아래에서 스프링으로 올라오는 카드 면.
 * 손잡이를 잡고(또는 시트 어디든) 아래로 끌면 따라 내려오고, 놓으면 닫히거나 제자리로 튕긴다.
 * 위로 끌면 고무줄처럼 조금만 늘어난다. 닫힐 때도 내려가는 애니메이션이 끝난 뒤 사라진다.
 */
export function Sheet({ visible, onClose, children, dragArea = 'all' }: SheetProps) {
  const { colors, cssVars } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const reduced = useReducedMotion();

  // 닫히는 동안에도 Modal과 내용을 남겨 둔다 (부르는 쪽은 보통 닫자마자 내용을 비운다)
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(children);
  if (visible && shown !== children) setShown(children);
  if (visible && !mounted) setMounted(true);

  /** 시트가 제자리에서 내려간 거리. 0 = 다 열림, h = 다 닫힘 */
  const y = useSharedValue(screenH);
  const h = useSharedValue(screenH);
  const opened = useRef(false);
  /** 시트 높이를 한 번이라도 쟀는지 (닫히는 중에 다시 열 때) */
  const measured = useRef(false);

  useEffect(() => {
    if (visible) {
      // 닫히던 시트를 다시 열면 onLayout이 다시 오지 않아서 여기서 올린다
      if (measured.current && !opened.current) {
        opened.current = true;
        y.set(
          reduced ? 0 : withTiming(0, { duration: motion.rise, easing: Easing.out(Easing.cubic) }),
        );
      }
      return;
    }
    if (!mounted) return;
    opened.current = false;
    const done = () => setMounted(false);
    y.set(
      withTiming(
        h.get(),
        { duration: reduced ? 0 : motion.fall, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) scheduleOnRN(done);
        },
      ),
    );
  }, [visible, mounted, reduced, y, h]);

  useEffect(() => {
    if (!mounted) measured.current = false;
  }, [mounted]);

  const open = (height: number) => {
    h.set(height);
    measured.current = true;
    if (opened.current || !visible) return;
    opened.current = true;
    y.set(height);
    y.set(reduced ? 0 : withTiming(0, { duration: motion.rise, easing: Easing.out(Easing.cubic) }));
  };

  const pan = usePanGesture({
    activeOffsetY: [-12, 8],
    failOffsetX: [-24, 24],
    onUpdate: (e) => {
      'worklet';
      const t = e.translationY;
      // 아래로는 그대로 따라오고, 위로는 고무줄처럼 덜 늘어난다
      y.set(t > 0 ? t : -Math.sqrt(-t) * 3);
    },
    onDeactivate: (e) => {
      'worklet';
      const close = y.get() > h.get() * CLOSE_RATIO || e.velocityY > CLOSE_VELOCITY;
      if (close) {
        // 손가락 속도를 이어받아 끝까지 내려간 뒤 닫는다 (닫힘 애니메이션이 한 번 더 돌지 않는다)
        y.set(
          withSpring(
            h.get(),
            { ...spring.snap, velocity: e.velocityY, overshootClamping: true },
            (finished) => {
              if (finished) scheduleOnRN(onClose);
            },
          ),
        );
      } else {
        y.set(withSpring(0, { ...spring.snap, velocity: e.velocityY }));
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [0, h.get()], [1, 0], 'clamp'),
  }));

  if (!mounted) return null;

  const handle = (
    <View className="items-center pb-5 pt-3">
      <View className="h-1 w-9 rounded-chip bg-control" />
    </View>
  );

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      {/* 웹에서 Modal은 포털이라 앱 루트의 색 변수를 이어받지 못한다. Android Modal은 제스처 루트가 따로 필요하다 */}
      <GestureHandlerRootView style={[StyleSheet.absoluteFill, cssVars]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>
        {/* 시트 안 입력칸이 키보드에 가리지 않게 시트를 키보드 위로 올린다 */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetPosition}
          pointerEvents="box-none">
          <DragArea on={dragArea === 'all'} gesture={pan}>
            <Animated.View
              style={[{ maxHeight: screenH - insets.top - 24 }, sheetStyle]}
              onLayout={(e) => open(e.nativeEvent.layout.height)}
              accessibilityViewIsModal>
              <View
                className="rounded-t-sheet bg-card px-5"
                style={{ paddingBottom: Math.max(insets.bottom, 12) + 16 }}>
                <DragArea on={dragArea === 'handle'} gesture={pan}>
                  {handle}
                </DragArea>
                {shown}
              </View>
              {/* 위로 끌어 늘어날 때 시트 아래가 비어 보이지 않게 채운다 */}
              <View className="absolute inset-x-0 top-full -mt-0.5 h-24 bg-card" />
            </Animated.View>
          </DragArea>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** on일 때만 제스처를 붙인다 (같은 제스처를 두 곳에 붙일 수 없다) */
function DragArea({
  on,
  gesture,
  children,
}: {
  on: boolean;
  gesture: ReturnType<typeof usePanGesture>;
  children: ReactNode;
}) {
  if (!on) return children;
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
}

/** 토스트: 하단 탭 위에 잠깐 뜨는 한 줄. 표시 여부는 부르는 쪽이 정한다 */
export function Toast({ message, bottom = 112 }: { message: string; bottom?: number }) {
  return (
    <Animated.View
      key={message}
      entering={FadeInDown.duration(motion.rise)}
      exiting={FadeOutDown.duration(motion.fall)}
      style={[styles.toastPosition, { bottom }]}
      accessibilityLiveRegion="polite">
      <View className="rounded-cta bg-toast px-4 py-3">
        <Text variant="sub" weight="medium" tone="onAccent">
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

// Animated.View는 className을 받지 않아 위치만 style로 둔다
const styles = StyleSheet.create({
  sheetPosition: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  toastPosition: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 50,
    pointerEvents: 'none',
  },
});
