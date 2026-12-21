import { requireOptionalNativeModule } from 'expo';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { declineCheckInCall } from '@/entities/check-in-call';
import { useStore } from '@/entities/demo';
import { request } from '@/shared/api';
import { checkInCallNative } from '@/shared/lib/check-in-call-native';

import { DECLINE, registerCallTask } from './android-task';
import { parseIncomingCall } from './payload';

/** 같은 전화를 두 번 처리하지 않게 한다 (알림 탭과 마지막 응답이 겹칠 수 있다) */
const handled = new Set<string>();
const once = (key: string) => (handled.has(key) ? false : (handled.add(key), true));

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[incoming-call]', e);
};

const accept = (checkInCallId: number) =>
  router.push({ pathname: '/ai-call', params: { checkInCallId: String(checkInCallId) } });

const sendVoipToken = (token: string) =>
  request<void>('/v1/notifications/device-tokens', {
    method: 'POST',
    body: { token, platform: 'IOS_VOIP' },
  });

/**
 * 안부 전화가 오면 받기·거절을 이어 준다.
 * - Android: 푸시(data-only)를 받는 작업을 등록하고, 알림의 받기·거절·탭을 처리한다
 * - iOS: 네이티브 CallKit 화면의 받기·거절과 VoIP 토큰을 이어 준다
 * Android는 알림 권한을 켠 상태에서만 동작하고, iOS의 VoIP(PushKit)는 알림 권한과 무관하다.
 */
export function useIncomingCall() {
  const granted = useStore((s) => s.perms.push === 'granted');

  useEffect(() => {
    const subs: { remove: () => void }[] = [];
    let cancelled = false;

    if (Platform.OS === 'android' && granted) {
      registerCallTask().catch(warn);
      // 푸시 네이티브 모듈이 없는 빌드에서는 expo-notifications를 불러오지 않는다
      if (requireOptionalNativeModule('ExpoPushTokenManager')) {
        import('expo-notifications')
          .then(async (Notifications) => {
            if (cancelled) return;
            const handle = (res: { actionIdentifier: string; notification: unknown }) => {
              const call = parseIncomingCall(res.notification);
              if (!call || !once(`${res.actionIdentifier}-${call.checkInCallId}`)) return;
              Notifications.dismissNotificationAsync(`check-in-call-${call.checkInCallId}`).catch(
                warn,
              );
              if (res.actionIdentifier === DECLINE) {
                declineCheckInCall(call.checkInCallId).catch(warn);
                return;
              }
              accept(call.checkInCallId);
            };
            subs.push(Notifications.addNotificationResponseReceivedListener(handle));
            // 앱이 꺼진 채 알림을 눌러 시작된 경우
            const last = await Notifications.getLastNotificationResponseAsync();
            if (last && !cancelled) handle(last);
          })
          .catch(warn);
      }
    }

    if (checkInCallNative) {
      const native = checkInCallNative;
      const token = native.getVoipToken();
      if (token) sendVoipToken(token).catch(warn);
      subs.push(
        native.addListener('onVoipToken', (e) => {
          if (e.token) sendVoipToken(e.token).catch(warn);
        }),
        native.addListener('onAnswer', (e) => {
          if (e.checkInCallId && once(`answer-${e.checkInCallId}`)) accept(e.checkInCallId);
        }),
        native.addListener('onDecline', (e) => {
          if (e.checkInCallId) declineCheckInCall(e.checkInCallId).catch(warn);
        }),
      );
      // 앱이 꺼져 있을 때 눌린 받기·거절
      for (const p of native.takePending()) {
        if (p.action === 'answer' && once(`answer-${p.checkInCallId}`)) accept(p.checkInCallId);
        else if (p.action === 'decline') declineCheckInCall(p.checkInCallId).catch(warn);
      }
    }

    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, [granted]);
}
