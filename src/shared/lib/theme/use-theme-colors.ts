import { Colors } from '@/shared/config';

import { useColorScheme } from './use-color-scheme';

export function useThemeColors() {
  const scheme = useColorScheme();
  return Colors[scheme === 'dark' ? 'dark' : 'light'];
}
