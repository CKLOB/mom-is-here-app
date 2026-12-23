import { request } from '@/shared/api';

export type CalendarEvent = {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  externalId?: string | null;
  allDay?: boolean;
  location?: string | null;
  source?: 'MANUAL' | 'DEVICE';
};

export type Weather = {
  regionCode: string;
  summary: string;
  temperatureCelsius: number;
  precipitationProbability?: number | null;
  todayMaxCelsius?: number | null;
  todayMinCelsius?: number | null;
};

export type TodaySnapshot = {
  calendarIntegrated: boolean;
  events: CalendarEvent[];
  weather?: Weather | null;
};

export const fetchToday = () => request<TodaySnapshot>('/v1/calendar/today');

export type CalendarEventBody = {
  title: string;
  startAt: string;
  endAt: string;
  allDay?: boolean;
  location?: string;
  externalId?: string;
};

export const createCalendarEvent = (body: CalendarEventBody) =>
  request<CalendarEvent>('/v1/calendar/events', { method: 'POST', body });

export const updateCalendarEvent = (id: number, body: Omit<CalendarEventBody, 'externalId'>) =>
  request<CalendarEvent>(`/v1/calendar/events/${id}`, { method: 'PUT', body });

export const deleteCalendarEvent = (id: number) =>
  request<void>(`/v1/calendar/events/${id}`, { method: 'DELETE' });

export type CalendarChore = {
  routineId: number;
  title: string;
  dueDate: string;
  cycleDays: number | null;
  category: 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';
};

export type CalendarDay = {
  date: string;
  events: CalendarEvent[];
  chores: CalendarChore[];
};

export type CalendarMonth = {
  year: number;
  month: number;
  calendarIntegrated: boolean;
  days: CalendarDay[];
};

export const fetchMonth = (year: number, month: number) =>
  request<CalendarMonth>(`/v1/calendar/month?year=${year}&month=${month}`);
