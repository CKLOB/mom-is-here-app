import '../global.css';

import { useFonts } from 'expo-font';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  type Href,
  router,
  Stack,
  ThemeProvider as NavThemeProvider,
  usePathname,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { useStore } from '@/entities/demo';
import '@/features/incoming-call';
import { setSessionExpiredHandler } from '@/shared/api';
import { fontFiles } from '@/shared/config';
import { defineMessages, tr, useLangStore } from '@/shared/lib/i18n';
import { useForcedLightStatusBar } from '@/shared/lib/status-bar';
import { ThemeProvider, useTheme } from '@/shared/lib/theme';
import { Toast } from '@/shared/ui';

const MIN_SPLASH_MS = 1500;

SplashScreen.preventAutoHideAsync();

focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export const unstable_settings = { anchor: 'onboarding' };

const m = defineMessages({
  ko: { expired: '로그인이 만료됐어요. 다시 로그인해 주세요' },
  en: { expired: 'Your session has expired. Please log in again' },
  ja: { expired: 'ログインの有効期限が切れました。もう一度ログインしてください' },
});

function useHydrated() {
  const app = useSyncExternalStore(
    (onChange) => useStore.persist.onFinishHydration(onChange),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
  const lang = useSyncExternalStore(
    (onChange) => useLangStore.persist.onFinishHydration(onChange),
    () => useLangStore.persist.hasHydrated(),
    () => false,
  );
  return app && lang;
}

function Navigation() {
  const { scheme, colors } = useTheme();
  const onboarded = useStore((s) => s.onboarded);
  const pendingInvite = useStore((s) => s.pendingInvite);
  const toast = useStore((s) => s.toast);
  const toastAction = useStore((s) => s.toastAction);
  const forceLight = useForcedLightStatusBar();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.page,
      card: colors.card,
      text: colors.text1,
      border: colors.hairline,
    },
  };

  useEffect(() => {
    setSessionExpiredHandler(() => {
      const { set, showToast } = useStore.getState();
      set({ onboarded: false });
      showToast(tr(m).expired);
    });
  }, []);

  // 로그인 전에 연 초대 링크로 돌아간다. 로그인 화면이 홈으로 보낸 다음에 쌓이도록 한 틱 미룬다
  useEffect(() => {
    if (!onboarded || !pendingInvite) return;
    const id = setTimeout(() => {
      useStore.getState().set({ pendingInvite: null });
      router.push(pendingInvite as Href);
    });
    return () => clearTimeout(id);
  }, [onboarded, pendingInvite]);

  return (
    <NavThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
          animation: 'ios_from_right',
          gestureEnabled: true,
        }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="auth" />
        </Stack.Protected>
      </Stack>
      {!!toast && <Toast message={toast} action={toastAction} />}
      <StatusBar style={scheme === 'dark' || forceLight ? 'light' : 'dark'} />
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);
  const hydrated = useHydrated();
  const theme = useStore((s) => s.theme);
  const fontScale = useStore((s) => s.fontScale);
  const ready = (loaded || !!error) && hydrated;

  const inCall = usePathname() === '/ai-call';
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (ready && (minElapsed || inCall)) SplashScreen.hideAsync();
  }, [ready, minElapsed, inCall]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <ThemeProvider preference={theme} fontScale={fontScale} fontsLoaded={loaded}>
          <QueryClientProvider client={queryClient}>
            <Navigation />
          </QueryClientProvider>
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
