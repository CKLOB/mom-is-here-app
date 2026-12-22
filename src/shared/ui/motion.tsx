import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Pressable,
  useWindowDimensions,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { spring } from '@/shared/config';

type PressableScaleProps = Omit<PressableProps, 'style'> & {
  className?: string;
  wrapStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children?: ReactNode;
};

export function PressableScale({
  scaleTo = 0.97,
  wrapStyle,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const press = usePressScale(scaleTo);
  return (
    <Animated.View style={[wrapStyle, press.style]}>
      <Pressable
        {...rest}
        onPressIn={(e) => {
          press.onPressIn();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          press.onPressOut();
          onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
}

export function usePressScale(scaleTo = 0.97) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return {
    style,
    onPressIn: () => {
      if (!reduced) scale.set(withSpring(scaleTo, spring.press));
    },
    onPressOut: () => {
      scale.set(withSpring(1, spring.release));
    },
  };
}

export function useKeyboard() {
  return useAnimatedKeyboard({
    isStatusBarTranslucentAndroid: true,
    isNavigationBarTranslucentAndroid: true,
  });
}

export function KeyboardAvoid({ children }: { children: ReactNode }) {
  const kb = useKeyboard();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const gap = useSharedValue(0);
  const { height } = useWindowDimensions();
  const anim = useAnimatedStyle(() => ({
    paddingBottom: Math.max(0, kb.height.get() - gap.get()),
  }));
  return (
    <Animated.View
      ref={ref}
      onLayout={() =>
        ref.current?.measureInWindow((_x, y, _w, h) => {
          gap.set(Math.max(0, height - (y + h)));
        })
      }
      style={[{ flex: 1 }, anim]}>
      {children}
    </Animated.View>
  );
}

export function StepSwap({ step, children }: { step: number; children: ReactNode }) {
  const [prev, setPrev] = useState(step);
  const [dir, setDir] = useState<1 | -1>(1);
  if (step !== prev) {
    setDir(step > prev ? 1 : -1);
    setPrev(step);
  }
  const enter = (dir > 0 ? FadeInRight : FadeInLeft).springify().damping(20).stiffness(220);
  return (
    <Animated.View key={step} entering={enter}>
      {children}
    </Animated.View>
  );
}

export function StepBar({ on }: { on: boolean }) {
  const anim = useAnimatedStyle(() => ({
    transform: [{ scaleX: withSpring(on ? 1 : 0, spring.snap) }],
  }));
  return (
    <View className="h-1 flex-1 overflow-hidden rounded-chip bg-hairline">
      <Animated.View style={[{ height: '100%', transformOrigin: 'left' }, anim]}>
        <View className="h-full rounded-chip bg-text-1" />
      </Animated.View>
    </View>
  );
}
