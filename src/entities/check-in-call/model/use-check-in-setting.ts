import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchCheckInSetting, updateCheckInSetting } from '../api/check-in-call';

const KEY = ['check-in-call-setting'] as const;

export const useCheckInSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCheckInSetting });

/** PUT이라 방해 금지·미루기까지 모두 담아 보낸다. 받은 설정에서 바꿀 값만 덮어 쓴다 */
export function useUpdateCheckInSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateCheckInSetting,
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
  });
}
