import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  completeScheduleEvent,
  fetchSchedules,
  undoScheduleEvent,
  type ScheduleList,
} from '../api/schedule';

const KEY = ['schedules'] as const;

export const useSchedules = (from: string, to: string, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: [...KEY, from, to],
    queryFn: () => fetchSchedules(from, to),
    enabled: options?.enabled,
  });

export function useCompleteEvent() {
  const qc = useQueryClient();
  const setCompleted = (id: number, completedAt: string | null) =>
    qc.setQueriesData<ScheduleList>({ queryKey: KEY }, (data) =>
      data
        ? {
            ...data,
            schedules: data.schedules.map((s) =>
              s.kind === 'EVENT' && s.id === id ? { ...s, completedAt } : s,
            ),
          }
        : data,
    );
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      done ? completeScheduleEvent(id) : undoScheduleEvent(id),
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: KEY });
      setCompleted(id, done ? new Date().toISOString() : null);
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: KEY }),
        qc.invalidateQueries({ queryKey: ['briefing-today'] }),
      ]),
    onSuccess: (saved) => setCompleted(saved.id, saved.completedAt),
    onError: (_e, { id, done }) => setCompleted(id, done ? null : new Date().toISOString()),
  });
}
