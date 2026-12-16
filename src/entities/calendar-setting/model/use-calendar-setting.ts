import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCalendarSetting,
  updateCalendarSetting,
  type CalendarSetting,
} from '../api/calendar-setting';

const KEY = ['calendar-setting'] as const;

export const useCalendarSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCalendarSetting });

/** PUT이라 enabled와 regionCode를 함께 보낸다 */
export function useUpdateCalendarSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateCalendarSetting,
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<CalendarSetting>(KEY);
      qc.setQueryData<CalendarSetting>(KEY, body);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
