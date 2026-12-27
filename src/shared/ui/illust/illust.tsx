import { useId, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs as SvgDefs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useThemeColors } from '@/shared/lib/theme';

export type IllustName =
  | 'letter'
  | 'envelope'
  | 'umbrella'
  | 'sun'
  | 'cloud'
  | 'snow'
  | 'basket'
  | 'pot'
  | 'shirt'
  | 'spray'
  | 'house'
  | 'calendar'
  | 'bubble'
  | 'heart'
  | 'list';

export const ILLUST_NAMES: IllustName[] = [
  'letter',
  'envelope',
  'umbrella',
  'sun',
  'cloud',
  'snow',
  'basket',
  'pot',
  'shirt',
  'spray',
  'house',
  'calendar',
  'bubble',
  'heart',
  'list',
];

function Defs({ id }: { id: string }) {
  return (
    <SvgDefs>
      <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0.35" y2="1">
        <Stop offset="0" stopColor="#c9e2ff" />
        <Stop offset="1" stopColor="#4593fc" />
      </LinearGradient>
      <LinearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#64a8ff" />
        <Stop offset="1" stopColor="#1b64da" />
      </LinearGradient>
      <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#ffffff" />
        <Stop offset="1" stopColor="#eef2f6" />
      </LinearGradient>
      <RadialGradient id={`${id}s`} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor="#191f28" stopOpacity={0.18} />
        <Stop offset="1" stopColor="#191f28" stopOpacity={0} />
      </RadialGradient>
    </SvgDefs>
  );
}

const lines = (x: number, y: number, w: number, n: number, gap = 7) =>
  Array.from({ length: n }, (_, i) => (
    <Rect
      key={i}
      x={x}
      y={y + i * gap}
      width={i === n - 1 ? w * 0.6 : w}
      height="3"
      rx="1.5"
      fill="#d1d6db"
    />
  ));

function body(name: IllustName, id: string): ReactNode {
  const B = `url(#${id}b)`;
  const D = `url(#${id}d)`;
  const P = `url(#${id}p)`;
  switch (name) {
    case 'letter':
      return (
        <>
          <Path d="M20 54 60 30l40 24v38a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8z" fill={D} />
          <Rect x="32" y="24" width="56" height="58" rx="5" fill={P} />
          {lines(40, 36, 40, 4)}
          <Path d="M20 56 60 82l40-26v36a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8z" fill={B} />
          <Path
            d="M20 92 52 70M100 92 68 70"
            stroke="#ffffff"
            strokeOpacity={0.35}
            strokeWidth="2"
          />
        </>
      );
    case 'envelope':
      return (
        <>
          <Rect x="18" y="34" width="84" height="58" rx="9" fill={B} />
          <Path
            d="M20 40 60 68l40-28"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.75}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <Path
            d="M22 88 50 64M98 88 70 64"
            stroke="#ffffff"
            strokeOpacity={0.35}
            strokeWidth="2.5"
          />
        </>
      );
    case 'umbrella':
      return (
        <>
          <Path
            d="M60 58v34a9 9 0 0 1-18 0"
            fill="none"
            stroke="#4e5968"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <Path
            d="M14 58a46 40 0 0 1 92 0c-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0-6-6-12-6-12 0z"
            fill={B}
          />
          <Path
            d="M60 18c-12 10-16 26-16 40M60 18c12 10 16 26 16 40"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.5}
            strokeWidth="2.5"
          />
          <Circle cx="60" cy="17" r="4" fill="#1b64da" />
        </>
      );
    case 'sun':
      return (
        <>
          {Array.from({ length: 8 }, (_, i) => (
            <Rect
              key={i}
              x="57"
              y="8"
              width="6"
              height="14"
              rx="3"
              fill="#90c2ff"
              transform={`rotate(${i * 45} 60 56)`}
            />
          ))}
          <Circle cx="60" cy="56" r="26" fill={B} />
          <Path
            d="M44 50a17 17 0 0 1 12-12"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.7}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      );
    case 'cloud':
      return (
        <>
          <Path d="M60 46a18 18 0 0 1 35.29-4.98A13 13 0 0 1 96 67H60z" fill={B} />
          <Path
            d="M42 88a18 18 0 0 1-1.25-35.95 24 24 0 0 1 47.17 4.06A16 16 0 0 1 86 88z"
            fill={P}
          />
        </>
      );
    case 'snow':
      return (
        <>
          <Path
            d="M44 68a16 16 0 0 1-1.18-31.96 22 22 0 0 1 43.1 4.1A14 14 0 0 1 84 68z"
            fill={B}
          />
          <Path
            d="M50 44a12 12 0 0 1 8-8"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.6}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <G fill={D}>
            <Circle cx="44" cy="82" r="4.5" />
            <Circle cx="64" cy="88" r="4.5" />
            <Circle cx="84" cy="80" r="4.5" />
            <Circle cx="54" cy="98" r="3.5" />
            <Circle cx="76" cy="98" r="3.5" />
          </G>
        </>
      );
    case 'basket':
      return (
        <>
          <Path
            d="M38 50c0-16 10-24 22-24s22 8 22 24"
            fill="none"
            stroke="#4e5968"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <Rect
            x="44"
            y="30"
            width="10"
            height="26"
            rx="3"
            fill="#03b26c"
            transform="rotate(-14 49 43)"
          />
          <Rect x="62" y="34" width="16" height="22" rx="4" fill={P} transform="rotate(10 70 45)" />
          <Path d="M18 52h84l-9 38a9 9 0 0 1-9 7H36a9 9 0 0 1-9-7z" fill={B} />
          <Path
            d="M44 62v24M60 62v24M76 62v24"
            stroke="#ffffff"
            strokeOpacity={0.45}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      );
    case 'pot':
      return (
        <>
          <Path
            d="M48 30c-4-6 4-10 0-16M62 30c-4-6 4-10 0-16M76 30c-4-6 4-10 0-16"
            fill="none"
            stroke="#b0b8c1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Rect x="14" y="52" width="14" height="8" rx="4" fill="#1b64da" />
          <Rect x="92" y="52" width="14" height="8" rx="4" fill="#1b64da" />
          <Path d="M24 46h72v34a16 16 0 0 1-16 16H40a16 16 0 0 1-16-16z" fill={B} />
          <Rect x="20" y="40" width="80" height="10" rx="5" fill={D} />
          <Rect x="54" y="33" width="12" height="8" rx="3" fill="#1b64da" />
        </>
      );
    case 'shirt':
      return (
        <>
          <Path
            d="M44 22 26 30 14 52l16 8 6-10v44a6 6 0 0 0 6 6h36a6 6 0 0 0 6-6V50l6 10 16-8-12-22-18-8c-2 8-8 12-16 12s-14-4-16-12z"
            fill={B}
          />
          <Path
            d="M44 22c2 8 8 12 16 12s14-4 16-12"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.7}
            strokeWidth="3"
          />
          <Circle cx="60" cy="62" r="10" fill={P} />
        </>
      );
    case 'spray':
      return (
        <>
          <Path d="M40 26h28l8 10H48z" fill="#1b64da" />
          <Path
            d="M76 30h14M84 22l10-6M84 38l10 6"
            stroke="#90c2ff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Rect x="44" y="36" width="20" height="12" rx="3" fill={D} />
          <Path
            d="M38 52a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v38a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8z"
            fill={B}
          />
          <Rect x="44" y="62" width="20" height="18" rx="4" fill={P} />
        </>
      );
    case 'house':
      return (
        <>
          <Path d="M60 20 16 56h12v36a6 6 0 0 0 6 6h52a6 6 0 0 0 6-6V56h12z" fill={B} />
          <Path d="M60 14 10 56l6 6 44-36 44 36 6-6z" fill={D} />
          <Rect x="50" y="68" width="20" height="30" rx="4" fill={P} />
          <Rect x="74" y="62" width="12" height="12" rx="3" fill="#ffffff" fillOpacity={0.7} />
        </>
      );
    case 'calendar':
      return (
        <>
          <Rect x="18" y="28" width="84" height="70" rx="12" fill={P} />
          <Path d="M18 40a12 12 0 0 1 12-12h60a12 12 0 0 1 12 12v8H18z" fill={B} />
          <Rect x="36" y="20" width="8" height="18" rx="4" fill="#1b64da" />
          <Rect x="76" y="20" width="8" height="18" rx="4" fill="#1b64da" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <Rect
                key={`${r}${c}`}
                x={30 + c * 16}
                y={58 + r * 12}
                width="10"
                height="7"
                rx="2"
                fill={r === 1 && c === 2 ? '#3182f6' : '#e5e8eb'}
              />
            )),
          )}
        </>
      );
    case 'bubble':
      return (
        <>
          <Path
            d="M24 30a12 12 0 0 1 12-12h48a12 12 0 0 1 12 12v32a12 12 0 0 1-12 12H58L40 90V74h-4a12 12 0 0 1-12-12z"
            fill={B}
          />
          <Rect x="34" y="32" width="52" height="6" rx="3" fill="#ffffff" fillOpacity={0.85} />
          <Rect x="34" y="46" width="34" height="6" rx="3" fill="#ffffff" fillOpacity={0.6} />
        </>
      );
    case 'heart':
      return (
        <>
          <Path
            d="M60 96S18 72 18 44a20 20 0 0 1 42-10 20 20 0 0 1 42 10c0 28-42 52-42 52z"
            fill={B}
          />
          <Path
            d="M34 40a10 10 0 0 1 12-8"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.7}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      );
    case 'list':
      return (
        <>
          <Rect x="26" y="20" width="68" height="80" rx="10" fill={P} />
          <Rect x="44" y="14" width="32" height="14" rx="6" fill={D} />
          {[0, 1, 2].map((i) => (
            <G key={i}>
              <Rect
                x="36"
                y={42 + i * 16}
                width="9"
                height="9"
                rx="3"
                fill={i === 0 ? '#3182f6' : '#e5e8eb'}
              />
              <Rect
                x="51"
                y={45 + i * 16}
                width={i === 2 ? 22 : 32}
                height="3.5"
                rx="1.75"
                fill="#d1d6db"
              />
            </G>
          ))}
        </>
      );
  }
}

type Props = {
  name: IllustName;
  size?: number;
  glow?: boolean;
};

export function Illust({ name, size = 96, glow }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const colors = useThemeColors();
  const width = glow ? size * 1.5 : size;
  const height = size * 1.15;

  return (
    <View
      style={{ width, height, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {glow && (
        <Svg width={width} height={height} style={{ position: 'absolute' }}>
          <SvgDefs>
            <RadialGradient id={`${id}g`} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
              <Stop offset="0" stopColor={colors.accentSoft} stopOpacity={1} />
              <Stop offset="1" stopColor={colors.accentSoft} stopOpacity={0} />
            </RadialGradient>
          </SvgDefs>
          <Ellipse
            cx={width / 2}
            cy={height / 2}
            rx={width / 2}
            ry={height / 2}
            fill={`url(#${id}g)`}
          />
        </Svg>
      )}
      <Svg viewBox="0 0 120 120" width={size} height={size} style={{ position: 'relative' }}>
        <Defs id={id} />
        <Ellipse cx="60" cy="108" rx="36" ry="6" fill={`url(#${id}s)`} />
        {body(name, id)}
      </Svg>
    </View>
  );
}
