import '../global.css';

import { useFonts } from 'expo-font';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useStore } from '@/entities/demo';
// 앱이 꺼져 있을 때 오는 안부 전화 푸시를 받는 작업은 앱 시작 때 정의돼 있어야 한다
import '@/features/incoming-call';
import { setSessionExpiredHandler } from '@/shared/api';
import { fontFiles } from '@/shared/config';
import { ThemeProvider, useTheme } from '@/shared/lib/theme';
import { Toast } from '@/shared/ui';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

// 로그인 전에는 onboarding·auth·invite 중 파일 이름 순으로 첫 화면이 정해져 약관(auth)이 먼저 떴다.
// 시작 화면을 onboarding으로 고정한다.
export const unstable_settings = { anchor: 'onboarding' };

/** 저장된 데모 상태(AsyncStorage)를 다 읽었는지 */
function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useStore.persist.onFinishHydration(onChange),
    () => useStore.persist.hasHydrated(),
    // 웹 정적 렌더(서버)에는 저장소가 없어 아직 안 읽은 것으로 본다
    () => false,
  );
}

function Navigation() {
  const { scheme, colors } = useTheme();
  const onboarded = useStore((s) => s.onboarded);
  const toast = useStore((s) => s.toast);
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

  // 토큰 재발급까지 거절되면 로그인 화면으로 돌려보낸다
  useEffect(() => {
    setSessionExpiredHandler(() => {
      const { set, showToast } = useStore.getState();
      set({ onboarded: false });
      showToast('로그인이 만료됐어요. 다시 로그인해 주세요');
    });
  }, []);

  return (
    <NavThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
          // Android도 iOS처럼 오른쪽에서 밀려 들어오고, 가장자리를 끌어 뒤로 갈 수 있다
          animation: 'ios_from_right',
          gestureEnabled: true,
        }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        {/* 온보딩 전에는 앱 대신 여기로 온다 */}
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="auth" />
        </Stack.Protected>
        {/* 초대받은 사람·부모용 화면은 온보딩과 상관없이 연다 */}
      </Stack>
      {!!toast && <Toast message={toast} />}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);
  const hydrated = useHydrated();
  const theme = useStore((s) => s.theme);
  const fontScale = useStore((s) => s.fontScale);
  const ready = (loaded || !!error) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider preference={theme} fontScale={fontScale} fontsLoaded={loaded}>
        <QueryClientProvider client={queryClient}>
          <Navigation />
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
