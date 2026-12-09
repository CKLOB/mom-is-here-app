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
  /** 면 스타일(배경·라운드·여백). 안쪽 Pressable에 그대로 들어간다 */
  className?: string;
  /**
   * 바깥 크기 틀. 행 안에서 늘어나야 하면 { flex: 1 }, 전체 폭이면 { alignSelf: 'stretch' }.
   * className의 flex-1·w-full은 안쪽에만 걸려 바깥 틀을 늘리지 못한다
   */
  wrapStyle?: StyleProp<ViewStyle>;
  /** 눌렀을 때 크기. 넓은 면일수록 1에 가깝게 (버튼 0.97, 카드 0.98) */
  scaleTo?: number;
  children?: ReactNode;
};

/**
 * 누르면 살짝 작아졌다가 뗄 때 튕기며 돌아오는 Pressable.
 * 버튼·카드·타일 같은 "누를 수 있는 면"은 이걸 쓴다. 투명도 변화(active:opacity)보다 손에 붙는 느낌이 난다.
 * 크기 애니메이션은 바깥 Animated.View가, 면 스타일(className)은 안쪽 Pressable이 맡는다.
 * (NativeWind className과 Reanimated 스타일을 한 컴포넌트에 섞으면 className 스타일이 사라진다)
 */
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

/**
 * PressableScale의 누름 반응만 떼어 쓴다. 면 안에 다른 버튼이 같이 있어
 * Pressable끼리 겹치면 안 될 때(타일의 … 버튼) style은 바깥 Animated.View에, 핸들러는 Pressable에 준다.
 */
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

/** 키보드 높이 (프레임마다 갱신). Android 앱은 edge-to-edge라 상태·내비 바가 투명하다 */
export function useKeyboard() {
  return useAnimatedKeyboard({
    isStatusBarTranslucentAndroid: true,
    isNavigationBarTranslucentAndroid: true,
  });
}

/**
 * 키보드가 올라오는 만큼 안쪽을 같은 프레임에 같이 올린다.
 * 화면 아래와 이 영역 사이 거리(하단 탭 등)는 재서 빼므로 탭 화면 안에서도 쓸 수 있다.
 */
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

/**
 * 단계형 흐름(온보딩·인증·녹음)의 본문을 바꿀 때 쓴다.
 * 다음 단계는 오른쪽에서, 이전 단계는 왼쪽에서 스프링으로 살짝 밀려 들어온다.
 */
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

/** 단계 진행 막대 한 칸: 채워질 때 왼쪽부터 스프링으로 찬다 */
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
