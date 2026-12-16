import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  acceptBriefingItem,
  excludeBriefingItem,
  fetchTodayBriefing,
  modifyBriefingItem,
  type BriefingItem,
} from '../api/briefing';

const KEY = ['briefing-today'] as const;

export const useTodayBriefing = () => useQuery({ queryKey: KEY, queryFn: fetchTodayBriefing });

/** 누르면 목록을 먼저 바꾸고 서버에 보낸다. 실패하면 되돌린다 */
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
    onSettled: refresh,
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
