import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { retryTransient } from '@/shared/api';

import { fetchAiStyle, updateAiStyle, type AiStyle, type AiStyleCode } from '../api/ai-style';

const KEY = ['ai-style'] as const;

export const useAiStyle = () => useQuery({ queryKey: KEY, queryFn: fetchAiStyle });

export function useUpdateAiStyle() {
  const qc = useQueryClient();
  return useMutation({
    ...retryTransient,
    mutationFn: (style: AiStyleCode) => updateAiStyle(style),
    onMutate: async (style) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<AiStyle>(KEY);
      qc.setQueryData<AiStyle>(KEY, (cur) => (cur ? { ...cur, style } : cur));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: KEY }),
        qc.invalidateQueries({ queryKey: ['briefing-today', 'summary'] }),
      ]),
  });
}
