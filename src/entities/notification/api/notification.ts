import { request } from '@/shared/api';

export type Intensity = 'LOW' | 'MEDIUM' | 'HIGH';

export type NotificationSetting = {
  enabled: boolean;
  intensity: Intensity;
  /** 서버는 'HH:mm' 또는 'HH:mm:ss'로 준다 */
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  snoozeUntil?: string | null;
};

export type UpdateNotificationBody = {
  enabled: boolean;
  intensity: Intensity;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
};

export const fetchNotificationSetting = () =>
  request<NotificationSetting>('/v1/notifications/settings');

export const updateNotificationSetting = (body: UpdateNotificationBody) =>
  request<NotificationSetting>('/v1/notifications/settings', { method: 'PUT', body });

/** 지금부터 minutes분 동안 잔소리를 멈춘다. 끝나는 시각은 응답의 snoozeUntil. 서버에 미루기를 취소하는 API는 없다 */
export const snoozeNotifications = (minutes: number) =>
  request<NotificationSetting>('/v1/notifications/settings/snooze', {
    method: 'POST',
    body: { minutes },
  });
