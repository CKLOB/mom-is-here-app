import { request } from '@/shared/api';

export type RoutineCategory = 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';

export type Routine = {
  id: number;
  name: string;
  category: RoutineCategory;
  cycleDays?: number;
  /** ESTIMATED: 짐작한 주기, OBSERVED: 완료 기록으로 계산한 주기 */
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

/** completedAt을 생략하면 지금 한 것으로 기록한다 */
export const completeRoutine = (id: number, completedAt?: string) =>
  request<Routine>(`/v1/routines/${id}/complete`, { method: 'POST', body: { completedAt } });

export const postponeRoutine = (id: number, days: number) =>
  request<Routine>(`/v1/routines/${id}/postpone`, { method: 'POST', body: { days } });

export const deleteRoutine = (id: number) =>
  request<void>(`/v1/routines/${id}`, { method: 'DELETE' });
