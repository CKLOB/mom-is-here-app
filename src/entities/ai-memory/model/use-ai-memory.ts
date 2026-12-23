import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteAllMemories,
  deleteCallMemo,
  deleteMemory,
  fetchCallMemos,
  fetchMemories,
  type AiMemory,
  type CallMemo,
} from '../api/ai-memory';

const MEMORY_KEY = ['ai-memories'] as const;
const CALL_MEMO_KEY = ['call-memos'] as const;

export const useAiMemories = () =>
  useQuery({ queryKey: MEMORY_KEY, queryFn: fetchMemories, retry: false });

export const useCallMemos = () =>
  useQuery({ queryKey: CALL_MEMO_KEY, queryFn: fetchCallMemos, retry: false });

export function useDeleteMemory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMemory,
    onSuccess: (_r, id) =>
      qc.setQueryData<AiMemory[]>(MEMORY_KEY, (list) => list?.filter((m) => m.memoryId !== id)),
    onSettled: () => qc.invalidateQueries({ queryKey: MEMORY_KEY }),
  });
}

export function useDeleteAllMemories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAllMemories,
    onSuccess: () => qc.setQueryData<AiMemory[]>(MEMORY_KEY, []),
    onSettled: () => qc.invalidateQueries({ queryKey: MEMORY_KEY }),
  });
}

export function useDeleteCallMemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCallMemo,
    onSuccess: (_r, id) =>
      qc.setQueryData<CallMemo[]>(CALL_MEMO_KEY, (list) => list?.filter((m) => m.callId !== id)),
    onSettled: () => qc.invalidateQueries({ queryKey: CALL_MEMO_KEY }),
  });
}
