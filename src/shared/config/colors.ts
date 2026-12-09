/** TDS 팔레트. 화면 코드에서 직접 쓰지 않는다 */
export const palette = {
  white: '#ffffff',
  black: '#000000',
  grey50: '#f9fafb',
  grey100: '#f2f4f6',
  grey200: '#e5e8eb',
  grey300: '#d1d6db',
  grey400: '#b0b8c1',
  grey500: '#8b95a1',
  grey600: '#6b7684',
  grey700: '#4e5968',
  grey800: '#333d4b',
  grey900: '#191f28',
  blue50: '#e8f3ff',
  blue100: '#c9e2ff',
  blue200: '#90c2ff',
  blue300: '#64a8ff',
  blue400: '#4593fc',
  blue500: '#3182f6',
  blue600: '#2272eb',
  blue700: '#1b64da',
  blue800: '#1957c2',
  blue900: '#194aa6',
  red500: '#f04452',
  green500: '#03b26c',
} as const;

const light = {
  /** 면: 0 page → 1 card → 2 inset/fill. 외곽선·그림자로 층을 만들지 않는다 */
  page: palette.grey100,
  card: palette.white,
  /** 카드 안의 면 */
  inset: palette.grey50,
  /** 채운 칩, 보조 버튼 */
  fill: palette.grey100,
  /** 탭 밑줄 바탕, 하단 탭 위 선, 외곽선 칩 */
  hairline: palette.grey200,

  text1: palette.grey900,
  text2: palette.grey600,
  text3: palette.grey500,
  /** 선택 안 된 탭·아이콘, placeholder */
  textOff: palette.grey400,

  /** 강조색 하나: 브랜드 마크, 주 CTA, 배너 부제, 일러스트에만 */
  accent: palette.blue500,
  accentPress: palette.blue600,
  accentSoft: palette.blue50,
  accentInk: palette.blue700,
  /** 강조 외곽선 태그 */
  accentLine: palette.blue200,

  /** 빨강은 글자에만 */
  danger: palette.red500,

  /** 칩 선택 채움, 토스트 바탕 */
  chipOn: palette.grey700,
  toast: palette.grey800,
  /** 보조 버튼(Cta fill/danger), 스켈레톤 */
  muted: palette.grey200,
  /** 체크 외곽선, 토글 꺼짐, 시트 손잡이 */
  control: palette.grey300,
  /** 강조·진한 면 위의 글자 */
  onAccent: palette.white,
  divider: palette.grey100,
  scrim: 'rgba(0, 0, 0, 0.4)',

  /**
   * 소셜 로그인 버튼 전용 브랜드 색. 공급자 가이드가 정한 색이라 다른 곳에 쓰지 않는다 (SocialButton만).
   * 카카오: 노랑 바탕 + 85% 검정 글자, Apple: 검정 바탕(다크는 흰 바탕), Google: 흰 바탕 + 회색 외곽선(다크는 어두운 바탕)
   */
  kakao: '#fee500',
  onKakao: '#262200',
  apple: palette.black,
  onApple: palette.white,
  google: palette.white,
  onGoogle: '#1f1f1f',
  googleLine: '#747775',
} as const;

export type ThemeColors = { [K in keyof typeof light]: string };

const dark: ThemeColors = {
  page: '#101317',
  card: '#1b1f25',
  inset: '#23282f',
  fill: '#2a3038',
  hairline: '#313842',
  text1: '#eef1f4',
  text2: '#a7b0bc',
  text3: '#87919e',
  textOff: '#59626e',
  accent: palette.blue400,
  accentPress: palette.blue500,
  accentSoft: '#19283d',
  accentInk: palette.blue200,
  accentLine: palette.blue700,
  danger: palette.red500,
  chipOn: '#3a424d',
  toast: '#3f4854',
  muted: '#313842',
  control: '#434b56',
  onAccent: palette.white,
  divider: '#262b33',
  scrim: 'rgba(0, 0, 0, 0.55)',
  kakao: '#fee500',
  onKakao: '#262200',
  apple: palette.white,
  onApple: palette.black,
  google: '#131314',
  onGoogle: '#e3e3e3',
  googleLine: '#8e918f',
};

export const Colors = { light, dark } as const;
export type ColorScheme = keyof typeof Colors;

/** Tailwind 클래스·CSS 변수 이름: text1 → text-1, accentPress → accent-press */
export function colorTokenName(key: string): string {
  return key.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
}

/** #rrggbb → "r g b" (rgb(var(--x) / <alpha-value>)에 넣을 값) */
function toChannels(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`색 토큰은 #rrggbb 형식이어야 해요: ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** 클래스로 쓰지 않고 JS로만 쓰는 색 (rgba) */
const JS_ONLY: (keyof ThemeColors)[] = ['scrim'];

export const classColorKeys = (Object.keys(light) as (keyof ThemeColors)[]).filter(
  (k) => !JS_ONLY.includes(k),
);

/** 테마 색을 CSS 변수로. ThemeProvider가 vars()로 앱 루트에 넣는다 */
export function colorVars(scheme: ColorScheme): Record<`--color-${string}`, string> {
  const out: Record<`--color-${string}`, string> = {};
  for (const k of classColorKeys)
    out[`--color-${colorTokenName(k)}`] = toChannels(Colors[scheme][k]);
  return out;
}
