import { cssInterop } from 'nativewind';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardChatScrollView,
  useReanimatedKeyboardAnimation,
  useWindowDimensions,
} from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

const scrollClasses = {
  className: 'style',
  contentContainerClassName: 'contentContainerStyle',
} as const;

cssInterop(KeyboardAwareScrollView, scrollClasses);
cssInterop(KeyboardChatScrollView, scrollClasses);

export { KeyboardAwareScrollView, KeyboardChatScrollView };

export function useKeyboardLift(gap = 0) {
  const { height, progress } = useReanimatedKeyboardAnimation();
  return useAnimatedStyle(
    () => ({ transform: [{ translateY: Math.min(0, height.get() + gap * progress.get()) }] }),
    [gap],
  );
}

export function useKeyboardDrop(distance: number) {
  const { progress } = useReanimatedKeyboardAnimation();
  return useAnimatedStyle(
    () => ({ transform: [{ translateY: distance * progress.get() }] }),
    [distance],
  );
}

export function useBottomGap() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [gap, setGap] = useState(0);
  const { height } = useWindowDimensions();
  const onLayout = () =>
    ref.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0) setGap(Math.max(0, Math.round(height - (y + h))));
    });
  return { ref, onLayout, gap };
}

type KeyboardFooterProps = {
  gap: number;
  onLayout?: (e: LayoutChangeEvent) => void;
  children: ReactNode;
};

export function KeyboardFooter({ gap, onLayout, children }: KeyboardFooterProps) {
  const lift = useKeyboardLift(gap);
  return (
    <Animated.View style={lift} onLayout={onLayout}>
      {children}
    </Animated.View>
  );
}
