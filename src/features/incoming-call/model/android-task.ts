import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { declineCheckInCall } from '@/entities/check-in-call';

import { parseIncomingCall } from './payload';

export const CALL_TASK = 'CHECK_IN_CALL_TASK';
export const CALL_CATEGORY = 'checkincall';
export const CALL_CHANNEL = 'incoming-call';
export const ACCEPT = 'accept';
export const DECLINE = 'decline';

/** 이 빌드에 푸시·작업 관리 네이티브 모듈이 있는지. 없는 예전 개발 빌드에서는 불러오는 순간 던져서 먼저 확인한다 */
const available = () =>
  Platform.OS === 'android' &&
  !!requireOptionalNativeModule('ExpoTaskManager') &&
  !!requireOptionalNativeModule('ExpoPushTokenManager');

/** 전화가 온 것처럼 눈에 띄는 알림(받기·거절 버튼)을 띄운다 */
async function ring(checkInCallId: number, callerName: string) {
  const Notifications = await import('expo-notifications');
  await Notifications.setNotificationChannelAsync(CALL_CHANNEL, {
    name: '안부 전화',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 400, 600, 400, 600],
    sound: 'default',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationCategoryAsync(CALL_CATEGORY, [
    { identifier: ACCEPT, buttonTitle: '받기', options: { opensAppToForeground: true } },
    {
      identifier: DECLINE,
      buttonTitle: '거절',
      options: { opensAppToForeground: false, isDestructive: true },
    },
  ]);
  await Notifications.scheduleNotificationAsync({
    identifier: `check-in-call-${checkInCallId}`,
    content: {
      title: `${callerName}에게서 전화가 왔어요`,
      body: '받으면 바로 통화가 시작돼요',
      categoryIdentifier: CALL_CATEGORY,
      data: { type: 'CHECK_IN_CALL', checkInCallId, callerName },
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      autoDismiss: false,
    },
    trigger: { channelId: CALL_CHANNEL },
  });
}

/**
 * 앱이 꺼져 있거나 백그라운드일 때 오는 안부 전화(data-only 푸시)를 받는 작업.
 * 반드시 앱 시작 때 한 번 정의돼 있어야 해서 루트 레이아웃이 이 파일을 불러온다.
 */
if (available()) {
  // 선택 모듈이라 있을 때만 불러온다
  /* eslint-disable @typescript-eslint/no-require-imports */
  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  /* eslint-enable @typescript-eslint/no-require-imports */
  TaskManager.defineTask(CALL_TASK, async ({ data, error }) => {
    if (error) return;
    const call = parseIncomingCall(data);
    if (!call) return;
    const isResponse = !!data && typeof data === 'object' && 'actionIdentifier' in data;
    if (isResponse) {
      // 앱을 열지 않고 알림의 "거절"만 눌렀을 때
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

/** 작업을 등록한다. 이미 등록돼 있어도 안전하다 */
export async function registerCallTask() {
  if (!available()) return;
  const Notifications = await import('expo-notifications');
  await Notifications.registerTaskAsync(CALL_TASK);
}
