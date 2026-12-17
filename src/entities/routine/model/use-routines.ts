import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { tempId } from '@/shared/lib/temp-id';

import {
  completeRoutine,
  createRoutine,
  deleteRoutine,
  fetchRoutines,
  postponeRoutine,
  type CreateRoutineBody,
  type Routine,
} from '../api/routine';
import { nextDueAt } from '../lib/due';

const KEY = ['routines'] as const;
const CREATE_KEY = ['routines', 'create'] as const;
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

  /**
   * 만들고, 마지막으로 한 날을 알면 완료 기록까지 남겨 다음 차례를 계산하게 한다.
   * 임시 id로 목록에 먼저 넣고 응답이 오면 서버 루틴으로 바꾼다. 실패하면 그 임시 루틴만 뺀다
   */
  const create = useMutation({
    mutationKey: CREATE_KEY,
    mutationFn: async ({ lastDoneAt, ...body }: CreateRoutineBody & { lastDoneAt?: string }) => {
      const routine = await createRoutine(body);
      return lastDoneAt ? completeRoutine(routine.id, lastDoneAt) : routine;
    },
    onMutate: async ({ lastDoneAt, name, category, initialCycleDays }) => {
      // 마지막 한 날을 모르면 서버는 만든 시각을 마지막 완료로 친다
      const now = new Date().toISOString();
      const last = lastDoneAt ?? now;
      const routine: Routine = {
        id: tempId(),
        name,
        category,
        cycleDays: initialCycleDays,
        // 사용자가 주기를 골라 만들면 서버는 짐작이 아닌 OBSERVED로 둔다
        source: 'OBSERVED',
        lastCompletedAt: last,
        nextDueAt: nextDueAt(last, initialCycleDays),
        createdAt: now,
      };
      await optimistic((list) => [...list, routine]);
      return { id: routine.id };
    },
    onSuccess: (saved, _v, ctx) =>
      qc.setQueryData<Routine[]>(KEY, (list) => list?.map((r) => (r.id === ctx?.id ? saved : r))),
    onError: (_e, _v, ctx) =>
      qc.setQueryData<Routine[]>(KEY, (list) => list?.filter((r) => r.id !== ctx?.id)),
    // 연달아 만드는 중이면 마지막 요청이 끝난 뒤에만 다시 받는다
    onSettled: () => {
      if (qc.isMutating({ mutationKey: CREATE_KEY }) === 1) refresh();
    },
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
