import { createContext, use, useMemo, type ReactNode } from 'react';
import { vars } from 'nativewind';
import { useColorScheme as useSystemColorScheme, View, type TextStyle } from 'react-native';

import {
  buildTypography,
  Colors,
  colorVars,
  fontStyle,
  type ColorScheme,
  type FontScale,
  type FontWeightName,
  type ThemeColors,
  type Typography,
} from '@/shared/config';

export type ThemePreference = 'system' | ColorScheme;

export type Theme = {
  scheme: ColorScheme;
  colors: ThemeColors;
  type: Typography;
  fontScale: FontScale;
  /** 굵기 스타일. SUIT를 못 불러왔으면 시스템 폰트 굵기 */
  font: (weight: FontWeightName) => TextStyle;
};

const ThemeContext = createContext<Theme | null>(null);

function createTheme(scheme: ColorScheme, fontScale: FontScale, fontsLoaded: boolean): Theme {
  return {
    scheme,
    colors: Colors[scheme],
    type: buildTypography(fontScale, fontsLoaded),
    fontScale,
    font: (weight) => fontStyle(weight, fontsLoaded),
  };
}

type Props = {
  /** 사용자 설정 화면 모드. 기본은 시스템을 따른다 */
  preference?: ThemePreference;
  /** 앱 안 글자 크기 설정 (OS 글자 크기와 별개로 곱해진다) */
  fontScale?: FontScale;
  /** false면 SUIT 대신 시스템 폰트를 쓴다 (폰트 로딩 실패) */
  fontsLoaded?: boolean;
  children: ReactNode;
};

export function ThemeProvider({
  preference = 'system',
  fontScale = 'md',
  fontsLoaded = true,
  children,
}: Props) {
  const system = useSystemColorScheme();
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => createTheme(scheme, fontScale, fontsLoaded),
    [scheme, fontScale, fontsLoaded],
  );

  // Tailwind 색 클래스(bg-card, text-text-1 …)가 읽는 CSS 변수
  const cssVars = useMemo(() => vars(colorVars(scheme)), [scheme]);

  return (
    <ThemeContext value={value}>
      <View className="flex-1" style={cssVars}>
        {children}
      </View>
    </ThemeContext>
  );
}

const fallback: Record<ColorScheme, Theme> = {
  light: createTheme('light', 'md', true),
  dark: createTheme('dark', 'md', true),
};

/** 현재 테마. ThemeProvider 밖에서는 시스템 모드 + 기본 글자 크기 */
export function useTheme(): Theme {
  const ctx = use(ThemeContext);
  const system = useSystemColorScheme();
  return ctx ?? fallback[system === 'dark' ? 'dark' : 'light'];
}

export function useThemeColors(): ThemeColors {
  return useTheme().colors;
}

export function useColorScheme(): ColorScheme {
  return useTheme().scheme;
}
