import type { TextStyle } from 'react-native';

/* SUIT는 같은 숫자에서 가늘어 보여 굵기를 한 단계씩 올려 쓴다
 * (normal Medium · medium SemiBold · semibold Bold · bold ExtraBold · extrabold Heavy).
 * fontWeight는 지정하지 않는다. 굵기는 fontFamily로 고른다. */
export const fontFiles = {
  'SUIT-Medium': require('../../../assets/fonts/SUIT-Medium.ttf'),
  'SUIT-SemiBold': require('../../../assets/fonts/SUIT-SemiBold.ttf'),
  'SUIT-Bold': require('../../../assets/fonts/SUIT-Bold.ttf'),
  'SUIT-ExtraBold': require('../../../assets/fonts/SUIT-ExtraBold.ttf'),
  'SUIT-Heavy': require('../../../assets/fonts/SUIT-Heavy.ttf'),
} as const;

export const fonts = {
  normal: 'SUIT-Medium',
  medium: 'SUIT-SemiBold',
  semibold: 'SUIT-Bold',
  bold: 'SUIT-ExtraBold',
  extrabold: 'SUIT-Heavy',
} as const satisfies Record<string, keyof typeof fontFiles>;

export type FontWeightName = keyof typeof fonts;

/** 폰트 로딩이 실패하면 시스템 폰트를 같은 굵기 단계로 쓴다 */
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

/** 기본 자간 -0.015em, 큰 글자는 굵기·자간을 토큰에 내장 */
const typeExtras: Record<TypeVariant, { em: number; weight?: FontWeightName }> = {
  display: { em: -0.025, weight: 'extrabold' }, // Typography 2: 첫 온보딩
  title: { em: -0.02, weight: 'bold' }, // Typography 4: 히어로·페이지 제목
  head: { em: -0.01, weight: 'bold' }, // Typography 5: 섹션 제목, 워드마크
  body: { em: -0.015 }, // Typography 6: 본문
  sub: { em: -0.015 }, // Typography 7: 보조
  meta: { em: -0.015 }, // sub 12: 날짜·라벨
  tiny: { em: -0.015 }, // sub 13: 하단 탭
};

/** 글자 크기 설정: 텍스트 토큰만 키워 레이아웃 구조는 그대로 */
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
