import type { ReactNode } from 'react';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import type { FontWeightName, ThemeColors, TypeVariant } from '@/shared/config';
import { hasBlankGlyph, systemFontFallback } from '@/shared/lib/font-gaps';
import { useTheme } from '@/shared/lib/theme';

/** 글자 색. style로 넣으므로 className의 글자색보다 항상 우선한다 */
export type TextTone = Extract<
  keyof ThemeColors,
  'text1' | 'text2' | 'text3' | 'textOff' | 'accent' | 'accentInk' | 'danger' | 'onAccent'
>;

/** 앱 안 글자 크기(xl)와 OS 글자 크기가 곱해져도 레이아웃이 버티는 상한 */
const MAX_FONT_MULTIPLIER = 1.5;

type Props = TextProps & {
  /** 타이포 단계. display는 첫 온보딩에만 */
  variant?: TypeVariant;
  /** 굵기. 제목 bold · 버튼 semibold · 본문 medium까지만 */
  weight?: FontWeightName;
  tone?: TextTone;
  /** 여백·정렬 등. 크기·굵기는 variant·weight로, 색은 tone으로 (글자색 클래스는 무시된다) */
  className?: string;
};

/**
 * 디자인 시스템 글자. RN Text 대신 이걸 쓴다.
 * 크기·굵기·색은 테마(JS)에서 정한다 (글자 크기 설정·폰트 대체·tone 우선). 여백·정렬은 클래스로.
 */
export function Text({
  variant = 'body',
  weight,
  tone = 'text1',
  className,
  style,
  ...rest
}: Props) {
  const { type, font, colors } = useTheme();
  const base = [type[variant], { color: colors[tone] }, weight && font(weight), style];
  // 글꼴에 모양이 없는 글자(예: "묹")가 있으면 시스템 글꼴로 그려 보이게 한다
  const blank = hasBlankGlyph(plainText(rest.children));
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
      // 한글을 어절(띄어쓰기) 단위로 줄바꿈해서 "요." 같은 한두 글자만 다음 줄로 내려가지 않게 한다
      lineBreakStrategyIOS="hangul-word"
      {...rest}
      className={className}
      style={blank ? [base, systemFontFallback(StyleSheet.flatten(base)?.fontFamily)] : base}
    />
  );
}

/** 글자 검사용: children에서 문자열·숫자만 이어 붙인다 (요소는 그 요소의 Text가 알아서 검사한다) */
function plainText(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(plainText).join('');
  return '';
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
