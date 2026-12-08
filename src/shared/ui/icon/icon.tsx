import { cssInterop } from 'nativewind';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cn } from '@/shared/lib/cn';

import { ICONS, type IconName } from './icons';

// className의 글자색(text-*)을 Svg color로 넘긴다. path는 currentColor로 칠한다
cssInterop(Svg, {
  className: { target: 'style', nativeStyleToProp: { color: true } },
});

type Props = {
  name: IconName;
  size?: number;
  /** 색은 글자색 클래스로: text-text-off, text-accent … 기본 text-text-1 */
  className?: string;
  /** JS에서 받은 색을 그대로 넘길 때 (탭바 tintColor 등) */
  color?: ColorValue;
};

/** className에 글자색이 있는지. 기본색 클래스와 같이 두면 어느 쪽이 이길지 CSS 순서에 달린다 */
const HAS_TEXT_COLOR = /(?:^|\s)text-/;

/** Wanted DS 아이콘. 선택 상태는 nameFill, 나머지는 외곽선 name */
export function Icon({ name, size = 24, className, color }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={
        color || HAS_TEXT_COLOR.test(className ?? '') ? className : cn('text-text-1', className)
      }
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no">
      {ICONS[name].map((p, i) => (
        <Path
          key={i}
          d={p.d}
          fillRule={'evenOdd' in p ? 'evenodd' : undefined}
          clipRule={'evenOdd' in p ? 'evenodd' : undefined}
        />
      ))}
    </Svg>
  );
}
