import { requireOptionalNativeModule } from 'expo';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useStore, type Perm } from '@/entities/demo';
import { tr } from '@/shared/lib/i18n';

import { registerDeviceToken } from '../api/device-token';
import { messages } from './messages';
import { openFromPush } from './open-from-push';

let lastSent: string | null = null;

const supported = () =>
  (Platform.OS === 'android' || Platform.OS === 'ios') &&
  !!requireOptionalNativeModule('ExpoPushTokenManager');

const toPerm = (p: { granted: boolean; status: string; canAskAgain: boolean }): Perm =>
  p.granted ? 'granted' : p.status === 'denied' && !p.canAskAgain ? 'denied' : 'ask';

const save = (perm: Perm) => {
  const { perms, setPerm } = useStore.getState();
  if (perms.push !== perm) setPerm('push', perm);
};

export async function syncPushPermission(): Promise<Perm | null> {
  if (!supported()) return null;
  const Notifications = await import('expo-notifications');
  const perm = toPerm(await Notifications.getPermissionsAsync());
  save(perm);
  return perm;
}

async function register() {
  if (!supported()) return;
  const Notifications = await import('expo-notifications');
  const { AndroidImportance } = Notifications;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: tr(messages).defaultChannel,
      importance: AndroidImportance.DEFAULT,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  const perm = cur.granted ? cur : await Notifications.requestPermissionsAsync();
  save(toPerm(perm));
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
  const qc = useQueryClient();

  useEffect(() => {
    if (!supported()) return;
    syncPushPermission().catch(warn);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') syncPushPermission().catch(warn);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!granted || !supported()) return;
    register().catch(warn);
    const subs: { remove: () => void }[] = [];
    let cancelled = false;
    const refresh = () => qc.invalidateQueries();
    import('expo-notifications')
      .then((Notifications) => {
        if (cancelled) return;
        subs.push(
          Notifications.addPushTokenListener(({ data }) => {
            send(String(data)).catch(warn);
          }),
          Notifications.addNotificationReceivedListener(refresh),
          Notifications.addNotificationResponseReceivedListener((r) => {
            refresh();
            Notifications.clearLastNotificationResponse();
            openFromPush(r, refresh).catch(warn);
          }),
        );
        const last = Notifications.getLastNotificationResponse();
        if (last) {
          Notifications.clearLastNotificationResponse();
          openFromPush(last, refresh).catch(warn);
        }
      })
      .catch(warn);
    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, [granted, qc]);
}
