import type { ReactNode } from 'react';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import type { FontWeightName, ThemeColors, TypeVariant } from '@/shared/config';
import { hasBlankGlyph, systemFontFallback } from '@/shared/lib/font-gaps';
import { useLang } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';

export type TextTone = Extract<
  keyof ThemeColors,
  'text1' | 'text2' | 'text3' | 'textOff' | 'accent' | 'accentInk' | 'danger' | 'onAccent'
>;

const MAX_FONT_MULTIPLIER = 1.5;

type Props = TextProps & {
  variant?: TypeVariant;
  weight?: FontWeightName;
  tone?: TextTone;
  className?: string;
};

export function Text({
  variant = 'body',
  weight,
  tone = 'text1',
  className,
  style,
  ...rest
}: Props) {
  const { type, font, colors } = useTheme();
  const lang = useLang();
  const base = [type[variant], { color: colors[tone] }, weight && font(weight), style];
  const blank = hasBlankGlyph(plainText(rest.children));
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
      lineBreakStrategyIOS={lang === 'ko' ? 'hangul-word' : 'standard'}
      {...rest}
      className={className}
      style={blank ? [base, systemFontFallback(StyleSheet.flatten(base)?.fontFamily)] : base}
    />
  );
}

function plainText(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(plainText).join('');
  return '';
}

function isTextLike(node: ReactNode): node is string | number | (string | number)[] {
  if (typeof node === 'string' || typeof node === 'number') return true;
  return (
    Array.isArray(node) &&
    node.length > 0 &&
    node.every((n) => typeof n === 'string' || typeof n === 'number')
  );
}

type TextOrNodeProps = Omit<Props, 'children'> & { children: ReactNode };

export function TextOrNode({ children, ...textProps }: TextOrNodeProps) {
  if (isTextLike(children)) return <Text {...textProps}>{children}</Text>;
  return <>{children}</>;
}
