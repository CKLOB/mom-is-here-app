import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchWebSearch, updateWebSearch, type WebSearchSetting } from '../api/web-search';

const KEY = ['web-search'] as const;

export const useWebSearch = () => useQuery({ queryKey: KEY, queryFn: fetchWebSearch });

export function useUpdateWebSearch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateWebSearch,
    onMutate: async (enabled: boolean) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<WebSearchSetting>(KEY);
      if (prev) qc.setQueryData<WebSearchSetting>(KEY, { ...prev, enabled });
      return { prev };
    },
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(KEY, ctx.prev),
  });
}
