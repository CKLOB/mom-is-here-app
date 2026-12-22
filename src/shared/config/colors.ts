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
  page: palette.grey100,
  card: palette.white,
  inset: palette.grey50,
  fill: palette.grey100,
  hairline: palette.grey200,

  text1: palette.grey900,
  text2: palette.grey600,
  text3: palette.grey500,
  textOff: palette.grey400,

  accent: palette.blue500,
  accentPress: palette.blue600,
  accentSoft: palette.blue50,
  accentInk: palette.blue700,
  accentLine: palette.blue200,

  danger: palette.red500,

  chipOn: palette.grey700,
  toast: palette.grey800,
  muted: palette.grey200,
  control: palette.grey300,
  onAccent: palette.white,
  divider: palette.grey100,
  scrim: 'rgba(0, 0, 0, 0.4)',

  kakao: '#fee500',
  onKakao: '#262200',
  apple: palette.black,
  onApple: palette.white,
  google: palette.white,
  onGoogle: '#1f1f1f',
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
  apple: palette.black,
  onApple: palette.white,
  google: palette.white,
  onGoogle: '#1f1f1f',
};

export const Colors = { light, dark } as const;
export type ColorScheme = keyof typeof Colors;

export function colorTokenName(key: string): string {
  return key.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
}

function toChannels(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`색 토큰은 #rrggbb 형식이어야 해요: ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

const JS_ONLY: (keyof ThemeColors)[] = ['scrim'];

export const classColorKeys = (Object.keys(light) as (keyof ThemeColors)[]).filter(
  (k) => !JS_ONLY.includes(k),
);

export function colorVars(scheme: ColorScheme): Record<`--color-${string}`, string> {
  const out: Record<`--color-${string}`, string> = {};
  for (const k of classColorKeys)
    out[`--color-${colorTokenName(k)}`] = toChannels(Colors[scheme][k]);
  return out;
}
