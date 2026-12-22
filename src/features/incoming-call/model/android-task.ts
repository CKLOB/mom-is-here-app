import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { declineCheckInCall } from '@/entities/check-in-call';
import { tr, useLangStore } from '@/shared/lib/i18n';

import { messages } from './messages';
import { parseIncomingCall } from './payload';

export const CALL_TASK = 'CHECK_IN_CALL_TASK';
export const CALL_CATEGORY = 'checkincall';
export const CALL_CHANNEL = 'incoming-call';
export const ACCEPT = 'accept';
export const DECLINE = 'decline';

const available = () =>
  Platform.OS === 'android' &&
  !!requireOptionalNativeModule('ExpoTaskManager') &&
  !!requireOptionalNativeModule('ExpoPushTokenManager');

async function ring(checkInCallId: number, callerName: string) {
  const Notifications = await import('expo-notifications');
  if (!useLangStore.persist.hasHydrated()) await useLangStore.persist.rehydrate();
  const t = tr(messages);
  await Notifications.setNotificationChannelAsync(CALL_CHANNEL, {
    name: t.channel,
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 400, 600, 400, 600],
    sound: 'default',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationCategoryAsync(CALL_CATEGORY, [
    { identifier: ACCEPT, buttonTitle: t.accept, options: { opensAppToForeground: true } },
    {
      identifier: DECLINE,
      buttonTitle: t.decline,
      options: { opensAppToForeground: false, isDestructive: true },
    },
  ]);
  await Notifications.scheduleNotificationAsync({
    identifier: `check-in-call-${checkInCallId}`,
    content: {
      title: t.title(callerName),
      body: t.body,
      categoryIdentifier: CALL_CATEGORY,
      data: { type: 'CHECK_IN_CALL', checkInCallId, callerName },
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      autoDismiss: false,
    },
    trigger: { channelId: CALL_CHANNEL },
  });
}

if (available()) {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  /* eslint-enable @typescript-eslint/no-require-imports */
  TaskManager.defineTask(CALL_TASK, async ({ data, error }) => {
    if (error) return;
    const call = parseIncomingCall(data);
    if (!call) return;
    const isResponse = !!data && typeof data === 'object' && 'actionIdentifier' in data;
    if (isResponse) {
      if ((data as { actionIdentifier?: string }).actionIdentifier === DECLINE) {
        const Notifications = await import('expo-notifications');
        await declineCheckInCall(call.checkInCallId).catch(() => undefined);
        await Notifications.dismissNotificationAsync(`check-in-call-${call.checkInCallId}`).catch(
          () => undefined,
        );
      }
      return;
    }
    await ring(call.checkInCallId, call.callerName).catch(() => undefined);
  });
}

export async function registerCallTask() {
  if (!available()) return;
  const Notifications = await import('expo-notifications');
  await Notifications.registerTaskAsync(CALL_TASK);
}
