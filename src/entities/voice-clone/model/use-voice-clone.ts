import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteMyVoice, fetchMyVoice, registerMyVoice } from '../api/voice-clone';

const KEY = ['voice-clone', 'me'] as const;

export const useMyVoice = () => useQuery({ queryKey: KEY, queryFn: fetchMyVoice });

export function useRegisterVoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: registerMyVoice,
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
  });
}

export function useDeleteVoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMyVoice,
    onSuccess: () => qc.setQueryData(KEY, { registered: false, createdAt: null }),
  });
}
