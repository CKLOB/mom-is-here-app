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
  const token = String(data);
  if (token === lastSent) return;
  await registerDeviceToken(token, Platform.OS === 'android' ? 'ANDROID' : 'IOS');
  lastSent = token;
}

/** 앱 안에서 알림을 켠 상태(perms.push)일 때 토큰을 등록한다 */
export function usePushRegistration() {
  const granted = useStore((s) => s.perms.push === 'granted');
  useEffect(() => {
    if (!granted) return;
    register().catch((e) => {
      if (__DEV__) console.warn('[push-token]', e);
    });
  }, [granted]);
}
