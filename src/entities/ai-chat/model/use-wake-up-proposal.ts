import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  acceptWakeUpProposal,
  declineWakeUpProposal,
  fetchWakeUpProposal,
  type AcceptWakeUpBody,
  type WakeUpProposal,
} from '../api/wake-up-proposal';

const ROOT = ['wake-up-proposal'] as const;

export const useWakeUpProposal = (id: number | null) =>
  useQuery({
    queryKey: [...ROOT, id],
    queryFn: () => fetchWakeUpProposal(id!),
    enabled: id != null,
    staleTime: 0,
    refetchInterval: (q) => {
      const waiting = q.state.data?.action?.status === 'WAITING_DEVICE';
      return waiting ? 15_000 : false;
    },
  });

export function useRefreshWakeUp() {
  const qc = useQueryClient();
  return useCallback(() => qc.invalidateQueries({ queryKey: ROOT }), [qc]);
}

export function useAcceptWakeUp() {
  const refresh = useRefreshWakeUp();
  return useMutation({
    mutationFn: ({ id, ...body }: AcceptWakeUpBody & { id: number }) =>
      acceptWakeUpProposal(id, body),
    onSettled: refresh,
  });
}

export function useDeclineWakeUp() {
  const qc = useQueryClient();
  const refresh = useRefreshWakeUp();
  return useMutation({
    mutationFn: declineWakeUpProposal,
    onSuccess: (p) => qc.setQueryData<WakeUpProposal>([...ROOT, p.id], p),
    onSettled: refresh,
  });
}
