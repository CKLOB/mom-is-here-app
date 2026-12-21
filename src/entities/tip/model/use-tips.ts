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
  type TipItem,
} from '../api/tip';

const SAVED = ['tips', 'saved'] as const;
const MINE = ['tips', 'mine'] as const;

export const useTips = (keyword: string) =>
  useQuery({ queryKey: ['tips', 'list', keyword.trim()], queryFn: () => fetchTips(keyword) });

export const useSavedTips = () => useQuery({ queryKey: SAVED, queryFn: fetchSavedTips });

export const useMyTips = () => useQuery({ queryKey: MINE, queryFn: fetchMyTips });

/** 팁을 보내면 내가 쓴 팁 목록을 다시 받는다 */
export function useCreateTip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTip,
    onSuccess: () => qc.invalidateQueries({ queryKey: MINE }),
  });
}

/** 내가 쓴 팁 삭제. 저장한 팁 목록에서도 사라질 수 있어 함께 다시 받는다 */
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

/** 저장·저장 취소: 저장한 팁 목록을 먼저 바꾸고, 실패하면 되돌린다 */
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
