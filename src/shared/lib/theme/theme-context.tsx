import { createContext, use, useMemo, type ReactNode } from 'react';
import { vars } from 'nativewind';
import {
  useColorScheme as useSystemColorScheme,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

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
  font: (weight: FontWeightName) => TextStyle;
  cssVars: ViewStyle;
};

const ThemeContext = createContext<Theme | null>(null);

function createTheme(scheme: ColorScheme, fontScale: FontScale, fontsLoaded: boolean): Theme {
  return {
    scheme,
    colors: Colors[scheme],
    type: buildTypography(fontScale, fontsLoaded),
    fontScale,
    font: (weight) => fontStyle(weight, fontsLoaded),
    cssVars: vars(colorVars(scheme)),
  };
}

type Props = {
  preference?: ThemePreference;
  fontScale?: FontScale;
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

  return (
    <ThemeContext value={value}>
      <View className="flex-1" style={value.cssVars}>
        {children}
      </View>
    </ThemeContext>
  );
}

const fallback: Record<ColorScheme, Theme> = {
  light: createTheme('light', 'md', true),
  dark: createTheme('dark', 'md', true),
};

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
