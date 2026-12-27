import { request } from '@/shared/api';

export type ScheduleEvent = {
  kind: 'EVENT';
  id: number;
  title: string;
  date: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  location: string | null;
  completedAt: string | null;
  externalId: string | null;
};

export type ScheduleRepeat = {
  kind: 'REPEAT';
  id: number;
  title: string;
  date: string;
  location: string | null;
  repeatTime: string | null;
  completedToday: boolean | null;
  overdue: boolean;
};

export type Schedule = ScheduleEvent | ScheduleRepeat;

export type ScheduleList = { calendarIntegrated: boolean; schedules: Schedule[] };

export const fetchSchedules = (from: string, to: string) =>
  request<ScheduleList>(`/v1/schedules?from=${from}&to=${to}`);

export const completeScheduleEvent = (id: number) =>
  request<ScheduleEvent>(`/v1/schedules/EVENT/${id}/complete`, { method: 'POST' });

export const undoScheduleEvent = (id: number) =>
  request<ScheduleEvent>(`/v1/schedules/EVENT/${id}/complete`, { method: 'DELETE' });
