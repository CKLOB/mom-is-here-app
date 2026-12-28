import type { Config } from 'tailwindcss';

import { classColorKeys, colorTokenName, colorVars } from './src/shared/config/colors';
import { contentMax, radius } from './src/shared/config/metrics';

const colors: Record<string, string> = { transparent: 'transparent' };
for (const k of classColorKeys) {
  const name = colorTokenName(k);
  colors[name] = `rgb(var(--color-${name}) / <alpha-value>)`;
}

export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    colors,
    borderRadius: {
      none: '0px',
      ...Object.fromEntries(Object.entries(radius).map(([k, v]) => [k, `${v}px`])),
    },
    extend: { maxWidth: { content: `${contentMax}px` } },
  },
  plugins: [
    ({ addBase }: { addBase: (base: Record<string, Record<string, string>>) => void }) =>
      addBase({ ':root': colorVars('light') }),
  ],
} satisfies Config;
