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

export type NotificationKind = 'CARE' | 'FAMILY' | 'AI' | 'ROUTINE';

export type NotificationItem = {
  id: number;
  kind: NotificationKind;
  title: string;
  body: string;
  /** 앱 안 상대 경로. 없거나 알 수 없으면 홈 */
  deepLink: string | null;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  items: NotificationItem[];
  nextCursor: number | null;
  hasNext: boolean;
};

export const fetchNotifications = (cursor?: number) =>
  request<NotificationPage>(`/v1/notifications?size=20${cursor ? `&cursor=${cursor}` : ''}`);

export const fetchUnreadCount = () =>
  request<{ unreadCount: number }>('/v1/notifications/unread-count');

export const markNotificationRead = (id: number) =>
  request<NotificationItem>(`/v1/notifications/${id}/read`, { method: 'PATCH' });

export const markAllNotificationsRead = () =>
  request<{ updatedCount: number }>('/v1/notifications/read-all', { method: 'POST' });
