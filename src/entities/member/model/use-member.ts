import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchMyProfile, updateMyDisplayName, updateMyLanguage } from '../api/member';

const KEY = ['member', 'me'] as const;

export const useMyProfile = () => useQuery({ queryKey: KEY, queryFn: fetchMyProfile });

export function useUpdateDisplayName() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateMyDisplayName,
    onSuccess: (saved) => {
      qc.setQueryData(KEY, saved);
    },
  });
}

export function useUpdateLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateMyLanguage,
    onSuccess: (saved) => {
      qc.setQueryData(KEY, saved);
    },
  });
}
