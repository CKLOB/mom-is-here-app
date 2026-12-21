import { request } from '@/shared/api';

export type CheckInFrequency = 'DAILY' | 'EVERY_OTHER_DAY' | 'WEEKLY';

/** 시각은 "HH:mm:ss" */
export type CheckInCallSetting = {
  enabled: boolean;
  frequency: CheckInFrequency;
  preferredWindowStart: string;
  preferredWindowEnd: string;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  snoozeUntil: string | null;
};

export const fetchCheckInSetting = () => request<CheckInCallSetting>('/v1/check-in-calls/settings');

export const updateCheckInSetting = (body: CheckInCallSetting) =>
  request<CheckInCallSetting>('/v1/check-in-calls/settings', { method: 'PUT', body });

/** 걸려 온 안부 전화를 받지 않는다 */
export const declineCheckInCall = (id: number) =>
  request<{ id: number; status: string }>(`/v1/check-in-calls/${id}/decline`, { method: 'POST' });
