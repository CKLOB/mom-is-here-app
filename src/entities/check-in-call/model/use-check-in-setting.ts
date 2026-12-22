import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchCheckInSetting, updateCheckInSetting } from '../api/check-in-call';

const KEY = ['check-in-call-setting'] as const;

export const useCheckInSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCheckInSetting });

export function useUpdateCheckInSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateCheckInSetting,
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
  });
}
