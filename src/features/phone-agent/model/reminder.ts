import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { alarmSupported } from '@/shared/lib/alarm-native';

const PREFIX = 'wake-reminder-';

export type Reminder = { id: string; at: number; title: string };

export type SetReminderResult = 'SCHEDULED' | 'NO_PERMISSION' | 'FAILED';

export const reminderSupported = () =>
  Platform.OS === 'ios' &&
  !alarmSupported() &&
  !!requireOptionalNativeModule('ExpoNotificationScheduler');

export async function setReminder(at: number, title: string): Promise<SetReminderResult> {
  if (!reminderSupported() || at <= Date.now()) return 'FAILED';
  try {
    const Notifications = await import('expo-notifications');
    const now = await Notifications.getPermissionsAsync();
    const { granted } = now.granted ? now : await Notifications.requestPermissionsAsync();
    if (!granted) return 'NO_PERMISSION';
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${at}`,
      content: { title, sound: 'default', data: { at, deepLink: '/my/alarms' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
    return 'SCHEDULED';
  } catch {
    return 'FAILED';
  }
}

export async function listReminders(): Promise<Reminder[]> {
  if (!reminderSupported()) return [];
  try {
    const Notifications = await import('expo-notifications');
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all
      .filter((n) => n.identifier.startsWith(PREFIX))
      .map((n) => ({
        id: n.identifier,
        at: Number(n.identifier.slice(PREFIX.length)),
        title: n.content.title ?? '',
      }))
      .filter((r) => r.at > Date.now())
      .sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}

export async function removeReminder(id: string) {
  try {
    const Notifications = await import('expo-notifications');
    await Notifications.cancelScheduledNotificationAsync(id);
    return true;
  } catch {
    return false;
  }
}

export function nextTimeAt(time: string, now = new Date()) {
  const [h, m] = time.split(':').map(Number);
  const at = new Date(now);
  at.setHours(h, m, 0, 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  return at.getTime();
}
