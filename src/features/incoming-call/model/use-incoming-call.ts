import { requireOptionalNativeModule } from 'expo';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { declineCheckInCall } from '@/entities/check-in-call';
import { useStore } from '@/entities/demo';
import { request } from '@/shared/api';
import { checkInCallNative } from '@/shared/lib/check-in-call-native';
import { tr } from '@/shared/lib/i18n';

import { clearCallNotification, DECLINE, registerCallTask, RING_TIMEOUT_MS } from './android-task';
import { messages } from './messages';
import { parseIncomingCall, type IncomingCall } from './payload';

const handled = new Set<string>();
const once = (key: string) => (handled.has(key) ? false : (handled.add(key), true));

const warn = (e: unknown) => {
  if (__DEV__) console.warn('[incoming-call]', e);
};

const accept = (checkInCallId: number, callerName?: string) =>
  router.push({
    pathname: '/ai-call',
    params: { checkInCallId: String(checkInCallId), ...(callerName ? { callerName } : {}) },
  });

/** 앱이 켜져 있을 때 온 전화: 통화 화면에서 벨을 울리고 받기·거절을 고른다 */
const ringInApp = ({ checkInCallId, callerName }: IncomingCall) =>
  router.push({
    pathname: '/ai-call',
    params: { checkInCallId: String(checkInCallId), callerName, ring: '1' },
  });

const expired = (postedAt: number) => Date.now() - postedAt > RING_TIMEOUT_MS;

const sendVoipToken = (token: string) =>
  request<void>('/v1/notifications/device-tokens', {
    method: 'POST',
    body: { token, platform: 'IOS_VOIP' },
  });

export function useIncomingCall() {
  const granted = useStore((s) => s.perms.push === 'granted');

  useEffect(() => {
    const subs: { remove: () => void }[] = [];
    let cancelled = false;

    if (Platform.OS === 'android' && granted) {
      registerCallTask().catch(warn);
      if (requireOptionalNativeModule('ExpoPushTokenManager')) {
        import('expo-notifications')
          .then(async (Notifications) => {
            if (cancelled) return;
            const handle = (res: { actionIdentifier: string; notification: { date: number } }) => {
              const call = parseIncomingCall(res.notification);
              if (!call || !once(`${res.actionIdentifier}-${call.checkInCallId}`)) return;
              clearCallNotification(call.checkInCallId).catch(warn);
              // 울림이 끝난 뒤에 누른 알림은 통화를 걸지 않는다 (늦게 받으면 만료 오류가 났다)
              if (expired(res.notification.date)) {
                useStore.getState().showToast(tr(messages).ended);
                return;
              }
              if (res.actionIdentifier === DECLINE) {
                declineCheckInCall(call.checkInCallId).catch(warn);
                return;
              }
              accept(call.checkInCallId, call.callerName);
            };
            // 타이머로 못 지운 지난 전화 알림을 앱을 열 때 지운다
            const sweep = async () => {
              for (const n of await Notifications.getPresentedNotificationsAsync()) {
                const call = parseIncomingCall(n);
                if (call && expired(n.date)) await clearCallNotification(call.checkInCallId);
              }
            };
            subs.push(
              Notifications.addNotificationResponseReceivedListener(handle),
              Notifications.addNotificationReceivedListener((n) => {
                // 앱을 보고 있을 때만 화면으로 받는다. 뒤에 있을 때는 알림의 받기·거절을 쓴다
                if (AppState.currentState !== 'active') return;
                const call = parseIncomingCall(n);
                if (!call || !once(`ring-${call.checkInCallId}`)) return;
                clearCallNotification(call.checkInCallId).catch(warn);
                ringInApp(call);
              }),
              AppState.addEventListener('change', (state) => {
                if (state === 'active') sweep().catch(warn);
              }),
            );
            sweep().catch(warn);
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
