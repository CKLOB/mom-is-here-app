import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { tempId } from '@/shared/lib/temp-id';

import {
  acceptCycleSuggestion,
  completeRoutine,
  createRepeat,
  createRoutine,
  deleteRoutine,
  fetchRoutines,
  postponeRoutine,
  rejectCycleSuggestion,
  updateRepeat,
  updateRoutine,
  type CreateRoutineBody,
  type RepeatBody,
  type Routine,
  type UpdateRoutineBody,
} from '../api/routine';
import { nextDueAt, postponedDueAt } from '../lib/due';

const KEY = ['routines'] as const;
const CREATE_KEY = ['routines', 'create'] as const;
const DAY = 86_400_000;

type CreateInput = CreateRoutineBody & { lastDoneAt?: string; notificationEnabled?: boolean };

type UpdateInput = { id: number; body: UpdateRoutineBody; repeat?: RepeatBody };

export const useRoutines = () => useQuery({ queryKey: KEY, queryFn: fetchRoutines });

export function useRefreshRoutines() {
  const qc = useQueryClient();
  return useCallback(() => qc.invalidateQueries({ queryKey: KEY }), [qc]);
}

export function useRoutineActions() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: KEY }),
      qc.invalidateQueries({ queryKey: ['schedules'] }),
      qc.invalidateQueries({ queryKey: ['briefing-today'] }),
    ]);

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

  const create = useMutation({
    mutationKey: CREATE_KEY,
    mutationFn: async ({ lastDoneAt, notificationEnabled, ...body }: CreateInput) => {
      let routine = await (body.repeatTime || body.location
        ? createRepeat(body)
        : createRoutine(body));
      try {
        if (lastDoneAt) routine = await completeRoutine(routine.id, lastDoneAt);
        if (notificationEnabled === false)
          routine = await updateRoutine(routine.id, { notificationEnabled });
      } catch {}
      return routine;
    },
    onMutate: async ({ lastDoneAt, notificationEnabled, ...body }) => {
      const now = new Date().toISOString();
      const last = lastDoneAt ?? now;
      const routine: Routine = {
        id: tempId(),
        name: body.name,
        category: body.category,
        cycleDays: body.initialCycleDays ?? null,
        weekdays: body.weekdays ?? [],
        notificationEnabled: notificationEnabled ?? true,
        source: 'OBSERVED',
        lastCompletedAt: body.dueOn ? undefined : last,
        nextDueAt: body.dueOn
          ? new Date(`${body.dueOn}T18:00:00`).toISOString()
          : body.initialCycleDays
            ? nextDueAt(last, body.initialCycleDays)
            : undefined,
        createdAt: now,
        oneTime: !!body.dueOn,
      };
      await optimistic((list) => [...list, routine]);
      return { id: routine.id };
    },
    onSuccess: (saved, _v, ctx) =>
      qc.setQueryData<Routine[]>(KEY, (list) => list?.map((r) => (r.id === ctx?.id ? saved : r))),
    onError: (_e, _v, ctx) =>
      qc.setQueryData<Routine[]>(KEY, (list) => list?.filter((r) => r.id !== ctx?.id)),
    onSettled: () => {
      if (qc.isMutating({ mutationKey: CREATE_KEY }) === 1) refresh();
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, body, repeat }: UpdateInput) => {
      if (Object.keys(body).length) await updateRoutine(id, body);
      if (repeat) await updateRepeat(id, repeat);
    },
    onMutate: ({ id, body, repeat }) =>
      optimistic(
        patch(id, (r) => ({
          ...r,
          ...body,
          ...(repeat ? { name: repeat.title } : {}),
          ...(repeat?.repeat === 'WEEKDAYS' ? { weekdays: repeat.weekdays, cycleDays: null } : {}),
          ...(repeat?.repeat === 'CYCLE' ? { cycleDays: repeat.cycleDays, weekdays: [] } : {}),
          ...(body.weekdays ? { cycleDays: null } : {}),
          ...(body.cycleDays ? { weekdays: [] } : {}),
        })),
      ),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: refresh,
  });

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

  const postpone = useMutation({
    mutationFn: ({ id, days }: { id: number; days: number }) => postponeRoutine(id, days),
    onMutate: ({ id, days }) =>
      optimistic(patch(id, (r) => ({ ...r, nextDueAt: postponedDueAt(r, days) }))),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: deleteRoutine,
    onMutate: (id: number) => optimistic((list) => list.filter((r) => r.id !== id)),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  const acceptSuggestion = useMutation({
    mutationFn: ({ id, cycleDays }: { id: number; cycleDays: number }) =>
      acceptCycleSuggestion(id, cycleDays),
    onMutate: ({ id, cycleDays }) =>
      optimistic(
        patch(id, (r) => ({
          ...r,
          cycleDays,
          cycleSuggestion: null,
          nextDueAt: r.lastCompletedAt ? nextDueAt(r.lastCompletedAt, cycleDays) : r.nextDueAt,
        })),
      ),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: refresh,
  });

  const rejectSuggestion = useMutation({
    mutationFn: rejectCycleSuggestion,
    onMutate: (id: number) => optimistic(patch(id, (r) => ({ ...r, cycleSuggestion: null }))),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  return { create, update, complete, postpone, remove, acceptSuggestion, rejectSuggestion };
}
