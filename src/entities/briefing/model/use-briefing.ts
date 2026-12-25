import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  acceptBriefingItem,
  excludeBriefingItem,
  fetchTodayBriefing,
  fetchTodaySummary,
  modifyBriefingItem,
  type BriefingItem,
} from '../api/briefing';

const KEY = ['briefing-today'] as const;

export const useTodayBriefing = () => useQuery({ queryKey: KEY, queryFn: fetchTodayBriefing });

export const useTodaySummary = () =>
  useQuery({ queryKey: [...KEY, 'summary'], queryFn: fetchTodaySummary });

export function useBriefingActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const optimistic = async (id: number, patch: Partial<BriefingItem>) => {
    await qc.cancelQueries({ queryKey: KEY });
    const prev = qc.getQueryData<BriefingItem[]>(KEY);
    qc.setQueryData<BriefingItem[]>(KEY, (list) =>
      list?.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    );
    return { prev };
  };
  const rollback = (ctx?: { prev?: BriefingItem[] }) => {
    if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
  };

  const accept = useMutation({
    mutationFn: acceptBriefingItem,
    onMutate: (id: number) => optimistic(id, { status: 'ACCEPTED' }),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: () =>
      Promise.all([
        refresh(),
        qc.invalidateQueries({ queryKey: ['routines'] }),
        qc.invalidateQueries({ queryKey: ['calendar-month'] }),
      ]),
  });
  const exclude = useMutation({
    mutationFn: excludeBriefingItem,
    onMutate: (id: number) => optimistic(id, { status: 'EXCLUDED' }),
    onError: (_e, _id, ctx) => rollback(ctx),
    onSettled: refresh,
  });
  const modify = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) => modifyBriefingItem(id, note),
    onMutate: ({ id, note }) => optimistic(id, { status: 'MODIFIED', note }),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: refresh,
  });
  return { accept, exclude, modify };
}
