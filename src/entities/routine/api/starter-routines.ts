import { request } from '@/shared/api';

import { fetchRoutines, type Routine, type RoutineCategory } from './routine';

type Day = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type StarterRoutine = { name: string; category: RoutineCategory } & (
  { initialCycleDays: number } | { weekdays: Day[] }
);

export async function createStarterRoutines(routines: StarterRoutine[]) {
  const existing = new Set((await fetchRoutines()).map((r) => r.category));
  const results = await Promise.allSettled(
    routines
      .filter((r) => !existing.has(r.category))
      .map((body) => request<Routine>('/v1/routines', { method: 'POST', body })),
  );
  if (results.some((r) => r.status === 'rejected'))
    throw new Error('starter routines partly failed');
}
