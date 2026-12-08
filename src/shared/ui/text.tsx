import type { ReactNode } from 'react';
import { Text as RNText, type TextProps } from 'react-native';

import type { FontWeightName, TypeVariant } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';

/** 글자 색. 클래스 이름이 그대로 보여야 Tailwind가 만든다 */
const TONE = {
  text1: 'text-text-1',
  text2: 'text-text-2',
  text3: 'text-text-3',
  textOff: 'text-text-off',
  accent: 'text-accent',
  accentInk: 'text-accent-ink',
  danger: 'text-danger',
  onAccent: 'text-on-accent',
} as const;

export type TextTone = keyof typeof TONE;

/** 앱 안 글자 크기(xl)와 OS 글자 크기가 곱해져도 레이아웃이 버티는 상한 */
const MAX_FONT_MULTIPLIER = 1.5;

type Props = TextProps & {
  /** 타이포 단계. display는 첫 온보딩에만 */
  variant?: TypeVariant;
  /** 굵기. 제목 bold · 버튼 semibold · 본문 medium까지만 */
  weight?: FontWeightName;
  tone?: TextTone;
  /** 여백·정렬 등. 크기·굵기는 variant·weight로, 색은 tone으로 */
  className?: string;
};

/**
 * 디자인 시스템 글자. RN Text 대신 이걸 쓴다.
 * 크기·굵기는 글자 크기 설정과 폰트 대체 때문에 테마(JS)에서, 색·여백은 클래스로.
 */
export function Text({
  variant = 'body',
  weight,
  tone = 'text1',
  className,
  style,
  ...rest
}: Props) {
  const { type, font } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
      {...rest}
      className={cn(TONE[tone], className)}
      style={[type[variant], weight && font(weight), style]}
    />
  );
}

/** 문자열·숫자(또는 그 배열, 예: `{n}개 확인`)인지. RN은 이것들을 Text 밖에 두면 죽는다 */
function isTextLike(node: ReactNode): node is string | number | (string | number)[] {
  if (typeof node === 'string' || typeof node === 'number') return true;
  return (
    Array.isArray(node) &&
    node.length > 0 &&
    node.every((n) => typeof n === 'string' || typeof n === 'number')
  );
}

type TextOrNodeProps = Omit<Props, 'children'> & { children: ReactNode };

/** 글자면 Text로 감싸고, 요소면 그대로 둔다 */
export function TextOrNode({ children, ...textProps }: TextOrNodeProps) {
  if (isTextLike(children)) return <Text {...textProps}>{children}</Text>;
  return <>{children}</>;
}
