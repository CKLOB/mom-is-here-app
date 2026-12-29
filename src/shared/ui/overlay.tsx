import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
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

import { contentMax, motion, spring } from '@/shared/config';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';

import { useKeyboardLift } from './keyboard';
import { uiMessages } from './messages';
import { Text } from './text';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  dragArea?: 'all' | 'handle';
};

const CLOSE_RATIO = 0.3;
const CLOSE_VELOCITY = 900;

export function Sheet({ visible, onClose, children, dragArea = 'all' }: SheetProps) {
  const { colors, cssVars } = useTheme();
  const t = useT(uiMessages);
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const reduced = useReducedMotion();
  const restInset = Math.max(insets.bottom, 12);
  const lift = useKeyboardLift(restInset);

  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(children);
  if (visible && shown !== children) setShown(children);
  if (visible && !mounted) setMounted(true);

  const y = useSharedValue(screenH);
  const h = useSharedValue(screenH);
  const opened = useRef(false);
  const measured = useRef(false);

  useEffect(() => {
    if (visible) {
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
    Keyboard.dismiss();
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
      y.set(t > 0 ? t : -Math.sqrt(-t) * 3);
    },
    onDeactivate: (e) => {
      'worklet';
      const close = y.get() > h.get() * CLOSE_RATIO || e.velocityY > CLOSE_VELOCITY;
      if (close) {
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
      <GestureHandlerRootView style={[StyleSheet.absoluteFill, cssVars]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          style={[styles.sheetPosition, Platform.OS === 'ios' && lift]}
          pointerEvents="box-none">
          <DragArea on={dragArea === 'all'} gesture={pan}>
            <Animated.View
              style={[styles.sheetColumn, { maxHeight: screenH - insets.top - 24 }, sheetStyle]}
              onLayout={(e) => open(e.nativeEvent.layout.height)}
              accessibilityViewIsModal>
              <View
                className="rounded-t-sheet bg-card px-5"
                style={{ paddingBottom: restInset + 16 }}>
                <DragArea on={dragArea === 'handle'} gesture={pan}>
                  {handle}
                </DragArea>
                {shown}
              </View>
              <View className="absolute inset-x-0 top-full -mt-0.5 h-24 bg-card" />
            </Animated.View>
          </DragArea>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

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

type ToastProps = {
  message: string;
  bottom?: number;
  action?: { label: string; onPress: () => void } | null;
};

export function Toast({ message, bottom = 112, action }: ToastProps) {
  return (
    <Animated.View
      key={message}
      entering={FadeInDown.duration(motion.rise)}
      exiting={FadeOutDown.duration(motion.fall)}
      style={[styles.toastPosition, { bottom }]}
      accessibilityLiveRegion="polite">
      <View className="max-w-content flex-row items-center gap-4 rounded-cta bg-toast px-4 py-3">
        <Text variant="sub" weight="medium" tone="onAccent" className="shrink">
          {message}
        </Text>
        {action && (
          <Pressable
            accessibilityRole="button"
            onPress={action.onPress}
            hitSlop={14}
            className="active:opacity-60">
            <Text variant="sub" weight="bold" tone="onAccent" className="underline">
              {action.label}
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheetPosition: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheetColumn: { width: '100%', maxWidth: contentMax, alignSelf: 'center' },
  toastPosition: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 50,
    pointerEvents: 'box-none',
  },
});
