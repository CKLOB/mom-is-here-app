import { request } from '@/shared/api';

export type CheckInFrequency = 'DAILY' | 'EVERY_OTHER_DAY' | 'WEEKLY';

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

export const declineCheckInCall = (id: number) =>
  request<{ id: number; status: string }>(`/v1/check-in-calls/${id}/decline`, { method: 'POST' });
