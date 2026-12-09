import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** 웹 rise: 새 자막이 살짝 나타난다. Animated.View는 className을 받지 않아 안쪽 View에 준다 */
export function Rise({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(220)}>
      <View className={className}>{children}</View>
    </Animated.View>
  );
}

const RING_BOX = {
  position: 'absolute',
  top: -10,
  left: -10,
  right: -10,
  bottom: -10,
  pointerEvents: 'none',
} as const;

/** 웹 call-ring: 아바타 바깥으로 퍼지며 사라지는 강조색 고리 (1.8초 주기) */
export function CallRing() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }), -1);
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: [{ scale: 0.92 + 0.26 * p.value }],
  }));
  return (
    <Animated.View style={[RING_BOX, style]}>
      {/* ds-ok: 통화 중 표시 고리 (웹 call-ring, 강조색 45% 외곽선) */}
      <View className="flex-1 rounded-chip border-2 border-accent/45" />
    </Animated.View>
  );
}
