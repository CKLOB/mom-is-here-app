import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useThemeColors } from '@/shared/lib/theme';

import { ICONS, type IconName } from './icons';

type Props = {
  name: IconName;
  size?: number;
  /** 기본은 text1. 토큰 색(colors.xxx)을 넘긴다 */
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
};

/** Wanted DS 아이콘. 선택 상태는 nameFill, 나머지는 외곽선 name */
export function Icon({ name, size = 24, color, style }: Props) {
  const colors = useThemeColors();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color ?? colors.text1}
      style={style}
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
