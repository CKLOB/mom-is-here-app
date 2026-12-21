import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useStore } from '@/entities/demo';

import { registerDeviceToken } from '../api/device-token';

let lastSent: string | null = null;

/** 휴대폰 알림 권한을 받고 기기 토큰을 서버에 등록한다. 실패해도 앱 사용에는 영향이 없어서 조용히 넘긴다 */
async function register() {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  // 푸시 네이티브 모듈이 없는 예전 개발 빌드에서는 expo-notifications를 불러오는 순간 던지므로 먼저 확인한다
  if (!requireOptionalNativeModule('ExpoPushTokenManager')) return;
  const Notifications = await import('expo-notifications');
  const { AndroidImportance } = Notifications;
  if (Platform.OS === 'android') {
    // Android 13+는 채널이 있어야 권한 창이 뜬다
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

// getDevicePushTokenAsync가 토큰 리스너도 부르므로 같은 토큰이 거의 동시에 두 번 들어온다.
// 보내기 전에 표시해 두어 한 번만 보내고, 실패하면 표시를 지워 다음에 다시 보내게 한다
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

/** 안내 시트에서 "계속하기"를 누른 바로 그 자리에서 휴대폰 알림 권한 창을 띄우고 토큰을 등록한다. 끝나면(허용·거절 모두) 돌아온다 */
export const requestPushPermission = () => register().catch(warn);

/** 앱 안에서 알림을 켠 상태(perms.push)일 때 토큰을 등록한다 */
export function usePushRegistration() {
  const granted = useStore((s) => s.perms.push === 'granted');
  useEffect(() => {
    if (!granted || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;
    // 푸시 네이티브 모듈이 없는 빌드에서는 expo-notifications를 불러오지 않는다
    if (!requireOptionalNativeModule('ExpoPushTokenManager')) return;
    register().catch(warn);
    // 앱이 켜져 있는 동안 푸시 서비스가 토큰을 바꾸면 옛 토큰으로는 알림이 가지 않는다. 바뀐 토큰을 바로 다시 보낸다
    // (리스너 안에서 getDevicePushTokenAsync를 부르면 리스너가 다시 불려 무한 반복된다)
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
