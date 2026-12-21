import { cssInterop } from 'nativewind';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cn } from '@/shared/lib/cn';

import { ICONS, type IconName } from './icons';

cssInterop(Svg, {
  className: { target: 'style', nativeStyleToProp: { color: true } },
});

type Props = {
  name: IconName;
  size?: number;
  className?: string;
  color?: ColorValue;
};

const HAS_TEXT_COLOR = /(?:^|\s)text-/;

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
