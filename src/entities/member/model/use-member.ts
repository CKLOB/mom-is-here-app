import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchMyProfile, updateMyDisplayName } from '../api/member';

const KEY = ['member', 'me'] as const;

export const useMyProfile = () => useQuery({ queryKey: KEY, queryFn: fetchMyProfile });

/** 표시 이름을 바꾼다. 가족에게는 다음에 불러올 때부터 새 이름으로 보인다 */
export function useUpdateDisplayName() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateMyDisplayName,
    onSuccess: (saved) => {
      qc.setQueryData(KEY, saved);
    },
  });
}
