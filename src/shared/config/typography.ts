import type { TextStyle } from 'react-native';

export const fonts = {
  normal: 'SUIT-Medium',
  medium: 'SUIT-SemiBold',
  semibold: 'SUIT-Bold',
  bold: 'SUIT-ExtraBold',
  extrabold: 'SUIT-Heavy',
} as const;

export type FontWeightName = keyof typeof fonts;

const systemWeights = {
  normal: '500',
  medium: '600',
  semibold: '700',
  bold: '800',
  extrabold: '900',
} as const satisfies Record<FontWeightName, TextStyle['fontWeight']>;

export function fontStyle(weight: FontWeightName, loaded = true): TextStyle {
  return loaded ? { fontFamily: fonts[weight] } : { fontWeight: systemWeights[weight] };
}

export type TypeVariant = 'display' | 'title' | 'head' | 'body' | 'sub' | 'meta' | 'tiny';
type TypeStep = { fontSize: number; lineHeight: number };

const typeExtras: Record<TypeVariant, { em: number; weight?: FontWeightName }> = {
  display: { em: -0.025, weight: 'extrabold' },
  title: { em: -0.02, weight: 'bold' },
  head: { em: -0.01, weight: 'bold' },
  body: { em: -0.015 },
  sub: { em: -0.015 },
  meta: { em: -0.015 },
  tiny: { em: -0.015 },
};

export const typeScales = {
  md: {
    display: { fontSize: 26, lineHeight: 35 },
    title: { fontSize: 20, lineHeight: 29 },
    head: { fontSize: 17, lineHeight: 25.5 },
    body: { fontSize: 15, lineHeight: 22.5 },
    sub: { fontSize: 13, lineHeight: 19.5 },
    meta: { fontSize: 12, lineHeight: 18 },
    tiny: { fontSize: 11, lineHeight: 16.5 },
  },
  lg: {
    display: { fontSize: 29, lineHeight: 39 },
    title: { fontSize: 22, lineHeight: 31 },
    head: { fontSize: 19, lineHeight: 28 },
    body: { fontSize: 17, lineHeight: 25.5 },
    sub: { fontSize: 15, lineHeight: 22 },
    meta: { fontSize: 13, lineHeight: 19.5 },
    tiny: { fontSize: 12, lineHeight: 18 },
  },
  xl: {
    display: { fontSize: 32, lineHeight: 42 },
    title: { fontSize: 25, lineHeight: 35 },
    head: { fontSize: 21, lineHeight: 30 },
    body: { fontSize: 19, lineHeight: 28.5 },
    sub: { fontSize: 16, lineHeight: 24 },
    meta: { fontSize: 14, lineHeight: 21 },
    tiny: { fontSize: 13, lineHeight: 19.5 },
  },
} as const satisfies Record<string, Record<TypeVariant, TypeStep>>;

export type FontScale = keyof typeof typeScales;
export type Typography = Record<TypeVariant, TextStyle & { fontSize: number; lineHeight: number }>;

export function buildTypography(scale: FontScale, fontsLoaded = true): Typography {
  const steps = typeScales[scale];
  const out = {} as Typography;
  for (const key of Object.keys(steps) as TypeVariant[]) {
    const { fontSize, lineHeight } = steps[key];
    const { em, weight } = typeExtras[key];
    out[key] = {
      fontSize,
      lineHeight,
      letterSpacing: Math.round(fontSize * em * 100) / 100,
      ...fontStyle(weight ?? 'normal', fontsLoaded),
    };
  }
  return out;
}
