import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** 웹 wave-bar: 세로로 0.35 ↔ 1 배 늘었다 줄었다 (1초 주기) */
export function WaveBar({ delay, className }: { delay: number; className: string }) {
  const s = useSharedValue(0.35);
  useEffect(() => {
    s.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
  }, [delay, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: s.value }] }));
  return (
    <Animated.View style={style}>
      <View className={className} />
    </Animated.View>
  );
}
