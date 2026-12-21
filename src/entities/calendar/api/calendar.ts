import { request } from '@/shared/api';

export type CalendarEvent = {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  /** 기기 캘린더에서 가져온 일정의 식별자. 앱에서 직접 넣은 일정은 없다 */
  externalId?: string | null;
};

export type Weather = { regionCode: string; summary: string; temperatureCelsius: number };

export type TodaySnapshot = {
  calendarIntegrated: boolean;
  events: CalendarEvent[];
  /** 날씨 공급자가 준비되지 않았으면 없다 */
  weather?: Weather | null;
};

export const fetchToday = () => request<TodaySnapshot>('/v1/calendar/today');

export type CalendarEventBody = {
  title: string;
  startAt: string;
  endAt: string;
  /** 같은 값으로 다시 보내면 새로 만들지 않고 갱신한다 (최대 255자) */
  externalId?: string;
};

export const createCalendarEvent = (body: CalendarEventBody) =>
  request<CalendarEvent>('/v1/calendar/events', { method: 'POST', body });

export const deleteCalendarEvent = (id: number) =>
  request<void>(`/v1/calendar/events/${id}`, { method: 'DELETE' });

export type CalendarChore = {
  routineId: number;
  title: string;
  /** yyyy-MM-dd */
  dueDate: string;
  cycleDays: number | null;
  category: 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';
};

export type CalendarDay = {
  /** yyyy-MM-dd */
  date: string;
  events: CalendarEvent[];
  chores: CalendarChore[];
};

export type CalendarMonth = {
  year: number;
  month: number;
  calendarIntegrated: boolean;
  /** 일정이나 집안일이 있는 날만 온다 */
  days: CalendarDay[];
};

export const fetchMonth = (year: number, month: number) =>
  request<CalendarMonth>(`/v1/calendar/month?year=${year}&month=${month}`);
