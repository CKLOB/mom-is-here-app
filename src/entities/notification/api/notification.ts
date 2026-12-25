import { request } from '@/shared/api';

export type Intensity = 'LOW' | 'MEDIUM' | 'HIGH';

export type NotificationSetting = {
  enabled: boolean;
  intensity: Intensity;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  snoozeUntil?: string | null;
  careEnabled?: boolean;
  familyEnabled?: boolean;
  eventReminderEnabled?: boolean;
  wakeUpProposalEnabled?: boolean;
};

/** careEnabled·familyEnabled를 빼면 서버가 지금 값을 그대로 둔다. */
export type UpdateNotificationBody = {
  enabled: boolean;
  intensity: Intensity;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  careEnabled?: boolean;
  familyEnabled?: boolean;
  eventReminderEnabled?: boolean;
  wakeUpProposalEnabled?: boolean;
};

export const fetchNotificationSetting = () =>
  request<NotificationSetting>('/v1/notifications/settings');

export const updateNotificationSetting = (body: UpdateNotificationBody) =>
  request<NotificationSetting>('/v1/notifications/settings', { method: 'PUT', body });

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
