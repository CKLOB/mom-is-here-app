import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createTip,
  deleteTip,
  fetchMyTips,
  fetchSavedTips,
  fetchTips,
  reportTip,
  saveTip,
  unsaveTip,
  updateTip,
  type TipBody,
  type TipItem,
} from '../api/tip';

const SAVED = ['tips', 'saved'] as const;
const MINE = ['tips', 'mine'] as const;

export const useTips = (keyword: string) =>
  useQuery({ queryKey: ['tips', 'list', keyword.trim()], queryFn: () => fetchTips(keyword) });

export const useSavedTips = () => useQuery({ queryKey: SAVED, queryFn: fetchSavedTips });

export const useMyTips = () => useQuery({ queryKey: MINE, queryFn: fetchMyTips });

export function useCreateTip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTip,
    onSuccess: () => qc.invalidateQueries({ queryKey: MINE }),
  });
}

export function useUpdateTip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: TipBody }) => updateTip(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tips'] }),
  });
}

export function useDeleteTip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTip,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tips'] }),
  });
}

export const useReportTip = () =>
  useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => reportTip(id, reason),
  });

export function useTipSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tip, save }: { tip: TipItem; save: boolean }) =>
      save ? saveTip(tip.id) : unsaveTip(tip.id),
    onMutate: async ({ tip, save }) => {
      await qc.cancelQueries({ queryKey: SAVED });
      const prev = qc.getQueryData<TipItem[]>(SAVED);
      qc.setQueryData<TipItem[]>(SAVED, (list = []) =>
        save ? [tip, ...list.filter((t) => t.id !== tip.id)] : list.filter((t) => t.id !== tip.id),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(SAVED, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: SAVED }),
  });
}
