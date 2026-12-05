export const Colors = {
  light: {
    text: '#11181C',
    textSecondary: '#687076',
    background: '#FFFFFF',
    tint: '#208AEF',
    tabIconDefault: '#687076',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    background: '#151718',
    tint: '#FFFFFF',
    tabIconDefault: '#9BA1A6',
  },
} as const;

export type ColorScheme = keyof typeof Colors;
