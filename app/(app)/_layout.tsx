import { Stack } from 'expo-router';

import { useIncomingCall } from '@/features/incoming-call';
import { useCalendarSync } from '@/features/calendar-sync';
import { usePushRegistration } from '@/features/push-token';
import { useSettingsSync } from '@/features/settings-sync';
import { useThemeColors } from '@/shared/lib/theme';

/** 온보딩을 마친 뒤의 앱: 하단 탭 + 탭 위로 올라오는 상세 화면 */
export default function AppLayout() {
  const colors = useThemeColors();
  useSettingsSync();
  useCalendarSync();
  useIncomingCall();
  usePushRegistration();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.page },
        animation: 'ios_from_right',
        fullScreenGestureEnabled: true,
      }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
