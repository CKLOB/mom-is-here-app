import { request } from '@/shared/api';

export type CalendarEvent = { id: number; title: string; startAt: string; endAt: string };

export type Weather = { regionCode: string; summary: string; temperatureCelsius: number };

export type TodaySnapshot = {
  calendarIntegrated: boolean;
  events: CalendarEvent[];
  /** 날씨 공급자가 준비되지 않았으면 없다 */
  weather?: Weather | null;
};

export const fetchToday = () => request<TodaySnapshot>('/v1/calendar/today');

export const createCalendarEvent = (body: { title: string; startAt: string; endAt: string }) =>
  request<CalendarEvent>('/v1/calendar/events', { method: 'POST', body });
