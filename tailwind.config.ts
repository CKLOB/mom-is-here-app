import type { Config } from 'tailwindcss';

import { classColorKeys, colorTokenName, colorVars } from './src/shared/config/colors';
import { radius } from './src/shared/config/metrics';

/**
 * 디자인 토큰 → Tailwind 클래스. 값은 src/shared/config가 기준이다.
 * 색은 CSS 변수라 ThemeProvider가 라이트·다크 값을 바꿔 넣는다.
 * colors·borderRadius는 extend가 아니라 덮어써서 토큰 밖의 값(bg-blue-500, rounded-lg)을 막는다.
 */
const colors: Record<string, string> = { transparent: 'transparent' };
for (const k of classColorKeys) {
  const name = colorTokenName(k);
  colors[name] = `rgb(var(--color-${name}) / <alpha-value>)`;
}

export default {
  // 웹 미리보기에서 media 모드면 css-interop이 오류를 낸다. 색은 CSS 변수라 dark: 변형을 쓰지 않아 영향이 없다
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    colors,
    borderRadius: {
      none: '0px',
      ...Object.fromEntries(Object.entries(radius).map(([k, v]) => [k, `${v}px`])),
    },
  },
  plugins: [
    // 라이트 기본값. ThemeProvider 밖(첫 프레임)에서도 색이 비지 않게
    ({ addBase }: { addBase: (base: Record<string, Record<string, string>>) => void }) =>
      addBase({ ':root': colorVars('light') }),
  ],
} satisfies Config;
