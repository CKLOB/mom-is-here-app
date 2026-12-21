import { useRef } from 'react';
import { Pressable, type HostInstance, type PressableProps } from 'react-native';

import { useTutorial } from '../model/use-tutorial';
import type { TabId } from '../model/steps';

type Props = PressableProps & { id: TabId; href?: string };

/** 하단 탭 버튼. 튜토리얼이 밝게 비춰 줄 수 있게 화면 위치를 알려 주고, 눌림을 튜토리얼에도 전한다 */
export function TutorialTabButton({ id, onPress, href: _href, ...rest }: Props) {
  const ref = useRef<HostInstance>(null);
  const register = useTutorial((s) => s.register);
  const tapped = useTutorial((s) => s.tapped);
  const measure = () =>
    ref.current?.measureInWindow((x, y, width, height) => {
      if (width > 0) register(id, { x, y, width, height });
    });
  return (
    <Pressable
      {...rest}
      ref={ref}
      onLayout={measure}
      onPress={(e) => {
        onPress?.(e);
        tapped(id);
      }}
    />
  );
}
