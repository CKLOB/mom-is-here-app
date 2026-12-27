import { useState, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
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
