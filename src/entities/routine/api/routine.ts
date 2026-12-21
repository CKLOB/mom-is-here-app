import { request } from '@/shared/api';

export type RoutineCategory = 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';

export type Routine = {
  id: number;
  name: string;
  category: RoutineCategory;
  cycleDays?: number;
  source: 'ESTIMATED' | 'OBSERVED';
  lastCompletedAt?: string;
  nextDueAt?: string;
  createdAt: string;
};

export type CreateRoutineBody = {
  name: string;
  category: RoutineCategory;
  initialCycleDays: number;
};

export const fetchRoutines = () => request<Routine[]>('/v1/routines');

export const createRoutine = (body: CreateRoutineBody) =>
  request<Routine>('/v1/routines', { method: 'POST', body });

export const completeRoutine = (id: number, completedAt?: string) =>
  request<Routine>(`/v1/routines/${id}/complete`, { method: 'POST', body: { completedAt } });

export const postponeRoutine = (id: number, days: number) =>
  request<Routine>(`/v1/routines/${id}/postpone`, { method: 'POST', body: { days } });

export const deleteRoutine = (id: number) =>
  request<void>(`/v1/routines/${id}`, { method: 'DELETE' });
