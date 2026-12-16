import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  completeRoutine,
  createRoutine,
  deleteRoutine,
  fetchRoutines,
  postponeRoutine,
  type CreateRoutineBody,
} from '../api/routine';

const KEY = ['routines'] as const;

export const useRoutines = () => useQuery({ queryKey: KEY, queryFn: fetchRoutines });

export function useRoutineActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });

  /** 만들고, 마지막으로 한 날을 알면 완료 기록까지 남겨 다음 차례를 계산하게 한다 */
  const create = useMutation({
    mutationFn: async ({ lastDoneAt, ...body }: CreateRoutineBody & { lastDoneAt?: string }) => {
      const routine = await createRoutine(body);
      return lastDoneAt ? completeRoutine(routine.id, lastDoneAt) : routine;
    },
    onSuccess: refresh,
  });
  const complete = useMutation({
    mutationFn: (id: number) => completeRoutine(id),
    onSuccess: refresh,
  });
  const postpone = useMutation({
    mutationFn: ({ id, days }: { id: number; days: number }) => postponeRoutine(id, days),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteRoutine, onSuccess: refresh });

  return { create, complete, postpone, remove };
}
