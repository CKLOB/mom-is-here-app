import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** 녹음 중 파형 막대 하나: 웹 animate-pulse처럼 깜빡인다 */
function WaveBar({ height, delay }: { height: number; delay: number }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withDelay(delay, withRepeat(withTiming(0.5, { duration: 1000 }), -1, true));
  }, [opacity, delay]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={anim}>
      <View className="w-1.5 rounded-chip bg-accent" style={{ height }} />
    </Animated.View>
  );
}

export function WaveBars({ heights }: { heights: number[] }) {
  return (
    <>
      {heights.map((h, i) => (
        <WaveBar key={i} height={h} delay={i * 120} />
      ))}
    </>
  );
}
