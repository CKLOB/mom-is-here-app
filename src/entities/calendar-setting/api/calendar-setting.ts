import { request } from '@/shared/api';

export type CalendarSetting = { enabled: boolean; regionCode?: string | null };

export const fetchCalendarSetting = () => request<CalendarSetting>('/v1/calendar/settings');

export const updateCalendarSetting = (body: { enabled: boolean; regionCode?: string | null }) =>
  request<CalendarSetting>('/v1/calendar/settings', { method: 'PUT', body });

/** 날씨 지역. code를 regionCode로 보낸다. 구·군이 없는 시·도는 name이 '전체'이고 code가 시·도 이름이다. */
export type WeatherRegion = { code: string; sido: string; name: string };

export const fetchWeatherRegions = () => request<WeatherRegion[]>('/v1/weather/regions');
