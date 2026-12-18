import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteMyVoice, fetchMyVoice, registerMyVoice } from '../api/voice-clone';

const KEY = ['voice-clone', 'me'] as const;

/** 내가 음색을 등록했는지 */
export const useMyVoice = () => useQuery({ queryKey: KEY, queryFn: fetchMyVoice });

export function useRegisterVoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: registerMyVoice,
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
  });
}

/** 등록한 음색을 지운다. 동의 철회와 별개로 목소리 데이터만 지운다 */
export function useDeleteVoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMyVoice,
    onSuccess: () => qc.setQueryData(KEY, { registered: false, createdAt: null }),
  });
}
