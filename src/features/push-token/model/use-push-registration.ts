import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useStore } from '@/entities/demo';

import { registerDeviceToken } from '../api/device-token';

let lastSent: string | null = null;

async function register() {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  if (!requireOptionalNativeModule('ExpoPushTokenManager')) return;
  const Notifications = await import('expo-notifications');
  const { AndroidImportance } = Notifications;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: '기본',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  const perm = cur.granted ? cur : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return;
  const { data } = await Notifications.getDevicePushTokenAsync();
  await send(String(data));
}

async function send(token: string) {
  if (token === lastSent) return;
  lastSent = token;
  try {
    await registerDeviceToken(token, Platform.OS === 'android' ? 'ANDROID' : 'IOS');
  } catch (e) {
    if (lastSent === token) lastSent = null;
    throw e;
  }
}

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[push-token]', e);
};

export const requestPushPermission = () => register().catch(warn);

export function usePushRegistration() {
  const granted = useStore((s) => s.perms.push === 'granted');
  useEffect(() => {
    if (!granted || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;
    if (!requireOptionalNativeModule('ExpoPushTokenManager')) return;
    register().catch(warn);
    let sub: { remove: () => void } | undefined;
    let cancelled = false;
    import('expo-notifications')
      .then((Notifications) => {
        if (cancelled) return;
        sub = Notifications.addPushTokenListener(({ data }) => {
          send(String(data)).catch(warn);
        });
      })
      .catch(warn);
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [granted]);
}
