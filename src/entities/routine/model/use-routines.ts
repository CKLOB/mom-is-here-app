import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  completeRoutine,
  createRoutine,
  deleteRoutine,
  fetchRoutines,
  postponeRoutine,
  type CreateRoutineBody,
  type Routine,
} from '../api/routine';

const KEY = ['routines'] as const;
const DAY = 86_400_000;

export const useRoutines = () => useQuery({ queryKey: KEY, queryFn: fetchRoutines });

/** 이 엔티티 밖(예: AI 통화 작업 등록)에서 루틴이 생겼을 때 목록을 다시 받게 한다 */
export function useRefreshRoutines() {
  const qc = useQueryClient();
  return useCallback(() => qc.invalidateQueries({ queryKey: KEY }), [qc]);
}

export function useRoutineActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });

  /** 서버 응답을 기다리지 않고 목록을 먼저 바꾼다. 실패하면 onError에서 되돌린다 */
  const optimistic = async (change: (list: Routine[]) => Routine[]) => {
    await qc.cancelQueries({ queryKey: KEY });
    const prev = qc.getQueryData<Routine[]>(KEY);
    qc.setQueryData<Routine[]>(KEY, (list) => (list ? change(list) : list));
    return { prev };
  };
  const rollback = (ctx: { prev?: Routine[] } | undefined) => {
    if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
  };
  const patch = (id: number, fn: (r: Routine) => Routine) => (list: Routine[]) =>
    list.map((r) => (r.id === id ? fn(r) : r));

  /** 만들고, 마지막으로 한 날을 알면 완료 기록까지 남겨 다음 차례를 계산하게 한다 */
  const create = useMutation({
    mutationFn: async ({ lastDoneAt, ...body }: CreateRoutineBody & { lastDoneAt?: string }) => {
      const routine = await createRoutine(body);
      return lastDoneAt ? completeRoutine(routine.id, lastDoneAt) : routine;
    },
    onSuccess: refresh,
  });

  // 완료: 지금 한 것으로 보고 다음 차례를 주기만큼 뒤로 민다 (서버도 같은 식으로 계산한다)
  const complete = useMutation({
    mutationFn: (id: number) => completeRoutine(id),
    onMutate: (id) =>
      optimistic(
        patch(id, (r) => {
          const now = Date.now();
          return {
            ...r,
            lastCompletedAt: new Date(now).toISOString(),
            nextDueAt: r.cycleDays ? new Date(now + r.cycleDays * DAY).toISOString() : r.nextDueAt,
          };
        }),
      ),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  // 미루기: 다음 차례(없으면 마지막 완료일, 그것도 없으면 지금)에서 days만큼 뒤로
  const postpone = useMutation({
    mutationFn: ({ id, days }: { id: number; days: number }) => postponeRoutine(id, days),
    onMutate: ({ id, days }) =>
      optimistic(
        patch(id, (r) => {
          const base = new Date(r.nextDueAt ?? r.lastCompletedAt ?? Date.now()).getTime();
          return { ...r, nextDueAt: new Date(base + days * DAY).toISOString() };
        }),
      ),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: deleteRoutine,
    onMutate: (id: number) => optimistic((list) => list.filter((r) => r.id !== id)),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  return { create, complete, postpone, remove };
}
