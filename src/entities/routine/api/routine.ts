import { request } from '@/shared/api';

export type RoutineCategory = 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';

export type Weekday =
  'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type Routine = {
  id: number;
  name: string;
  category: RoutineCategory;
  cycleDays?: number | null;
  source: 'ESTIMATED' | 'OBSERVED';
  lastCompletedAt?: string;
  nextDueAt?: string;
  createdAt: string;
  weekdays?: Weekday[];
  notificationEnabled?: boolean;
  recordedCycleDays?: number | null;
  cycleSuggestion?: CycleSuggestion | null;
  oneTime?: boolean;
};

export type CycleSuggestion = {
  currentCycleDays: number;
  suggestedCycleDays: number;
  intervalCount: number;
};

export type CreateRoutineBody = {
  name: string;
  category: RoutineCategory;
  initialCycleDays?: number;
  weekdays?: Weekday[];
  dueOn?: string;
  repeatTime?: string;
  location?: string;
};

export type RepeatBody = {
  title: string;
  repeatTime?: string;
  location?: string;
} & ({ repeat: 'CYCLE'; cycleDays: number } | { repeat: 'WEEKDAYS'; weekdays: Weekday[] });

type SavedRepeat = {
  id: number;
  title: string;
  date: string;
  cycleDays: number | null;
  weekdays: Weekday[] | null;
  category: RoutineCategory | null;
  repeatTime: string | null;
};

export type UpdateRoutineBody = {
  name?: string;
  cycleDays?: number;
  weekdays?: Weekday[];
  notificationEnabled?: boolean;
};

export const fetchRoutines = () => request<Routine[]>('/v1/routines');

export const createRoutine = (body: CreateRoutineBody) =>
  request<Routine>('/v1/routines', { method: 'POST', body });

const repeatOf = (body: CreateRoutineBody): RepeatBody => {
  const common = { title: body.name, repeatTime: body.repeatTime, location: body.location };
  return body.weekdays
    ? { ...common, repeat: 'WEEKDAYS', weekdays: body.weekdays }
    : { ...common, repeat: 'CYCLE', cycleDays: body.initialCycleDays ?? 1 };
};

export async function createRepeat(body: CreateRoutineBody): Promise<Routine> {
  const saved = await request<SavedRepeat>('/v1/schedules', {
    method: 'POST',
    body: { ...repeatOf(body), category: body.category },
  });
  return {
    id: saved.id,
    name: saved.title,
    category: saved.category ?? body.category,
    cycleDays: saved.cycleDays,
    weekdays: saved.weekdays ?? [],
    source: 'ESTIMATED',
    nextDueAt: new Date(`${saved.date}T${saved.repeatTime ?? '18:00'}:00+09:00`).toISOString(),
    createdAt: new Date().toISOString(),
    notificationEnabled: true,
  };
}

export const updateRepeat = (id: number, body: RepeatBody) =>
  request<SavedRepeat>(`/v1/schedules/REPEAT/${id}`, { method: 'PUT', body });

export const updateRoutine = (id: number, body: UpdateRoutineBody) =>
  request<Routine>(`/v1/routines/${id}`, { method: 'PATCH', body });

export const completeRoutine = (id: number, completedAt?: string) =>
  request<Routine>(`/v1/routines/${id}/complete`, { method: 'POST', body: { completedAt } });

export const postponeRoutine = (id: number, days: number) =>
  request<Routine>(`/v1/routines/${id}/postpone`, { method: 'POST', body: { days } });

export const acceptCycleSuggestion = (id: number, cycleDays: number) =>
  request<Routine>(`/v1/routines/${id}/cycle-suggestion/accept`, {
    method: 'POST',
    body: { cycleDays },
  });

export const rejectCycleSuggestion = (id: number) =>
  request<Routine>(`/v1/routines/${id}/cycle-suggestion/reject`, { method: 'POST' });

export const deleteRoutine = (id: number) =>
  request<void>(`/v1/routines/${id}`, { method: 'DELETE' });
