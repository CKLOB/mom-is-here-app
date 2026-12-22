import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createGuide,
  createRoutineFromGuide,
  fetchGuide,
  setGuideItemChecked,
  type Guide,
  type GuideItem,
  type GuideRoutineCategory,
} from '../api/guide';

const key = (id: number) => ['guide', id] as const;

export const useGuide = (id: number | undefined) =>
  useQuery({ queryKey: key(id ?? 0), queryFn: () => fetchGuide(id!), enabled: id !== undefined });

export function useCreateGuide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createGuide,
    onSuccess: (g) => qc.setQueryData(key(g.id), g),
  });
}

const toggle = (items: GuideItem[], itemId: number, checked: boolean) =>
  items.map((i) => (i.id === itemId ? { ...i, checked } : i));

export function useSetGuideItem(guideId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, checked }: { itemId: number; checked: boolean }) =>
      setGuideItemChecked(guideId, itemId, checked),
    onMutate: async ({ itemId, checked }) => {
      await qc.cancelQueries({ queryKey: key(guideId) });
      const prev = qc.getQueryData<Guide>(key(guideId));
      qc.setQueryData<Guide>(key(guideId), (g) =>
        g
          ? {
              ...g,
              supplies: toggle(g.supplies, itemId, checked),
              steps: toggle(g.steps, itemId, checked),
              checklist: toggle(g.checklist, itemId, checked),
            }
          : g,
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key(guideId), ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(guideId) }),
  });
}

export function useGuideRoutine(guideId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { category: GuideRoutineCategory; initialCycleDays: number }) =>
      createRoutineFromGuide(guideId, body),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['routines'] }),
        qc.invalidateQueries({ queryKey: key(guideId) }),
      ]),
  });
}
