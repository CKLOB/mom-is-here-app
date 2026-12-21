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
