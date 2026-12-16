import { request } from '@/shared/api';

export type CalendarSetting = { enabled: boolean; regionCode?: string | null };

export const fetchCalendarSetting = () => request<CalendarSetting>('/v1/calendar/settings');

export const updateCalendarSetting = (body: { enabled: boolean; regionCode?: string | null }) =>
  request<CalendarSetting>('/v1/calendar/settings', { method: 'PUT', body });
