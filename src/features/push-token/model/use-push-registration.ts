import { requireOptionalNativeModule } from 'expo';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useStore, type Perm } from '@/entities/demo';
import { checkInCallNative } from '@/shared/lib/check-in-call-native';
import { tr } from '@/shared/lib/i18n';

import { deleteDeviceToken, registerDeviceToken } from '../api/device-token';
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

async function currentPushToken() {
  if (lastSent) return lastSent;
  if (!supported()) return null;
  const Notifications = await import('expo-notifications');
  if (!(await Notifications.getPermissionsAsync()).granted) return null;
  return String((await Notifications.getDevicePushTokenAsync()).data);
}

/**
 * 로그아웃 직전(인증이 살아 있을 때)에 부른다. 이 폰의 푸시·VoIP 토큰을 지금 계정에서 떼어
 * 로그아웃한 뒤에 이전 계정의 알림이 오지 않게 한다. 실패하거나 오래 걸려도 로그아웃은 막지 않는다.
 */
export async function unregisterPushTokens() {
  const tokens = [
    await currentPushToken().catch(() => null),
    checkInCallNative?.getVoipToken() ?? null,
  ].filter((t): t is string => !!t);
  lastSent = null;
  if (!tokens.length) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 3000));
  await Promise.race([Promise.allSettled(tokens.map(deleteDeviceToken)), timeout]);
}

export function usePushRegistration() {
  const granted = useStore((s) => s.perms.push === 'granted');
  const qc = useQueryClient();

  // 로그아웃·세션 만료·탈퇴로 앱 화면을 떠나면 다음 로그인 때 같은 토큰을 새 계정으로 다시 보낸다
  useEffect(
    () => () => {
      lastSent = null;
    },
    [],
  );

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
