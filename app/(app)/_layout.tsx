import { Stack } from 'expo-router';

import { useIncomingCall } from '@/features/incoming-call';
import { useCalendarSync } from '@/features/calendar-sync';
import { DeviceRunnerHost } from '@/features/phone-agent';
import { usePushRegistration } from '@/features/push-token';
import { useSettingsSync } from '@/features/settings-sync';
import { useThemeColors } from '@/shared/lib/theme';

export default function AppLayout() {
  const colors = useThemeColors();
  useSettingsSync();
  useCalendarSync();
  useIncomingCall();
  usePushRegistration();
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
          animation: 'ios_from_right',
          fullScreenGestureEnabled: true,
        }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      <DeviceRunnerHost />
    </>
  );
}
