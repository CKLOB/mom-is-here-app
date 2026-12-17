import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCalendarSetting,
  updateCalendarSetting,
  type CalendarSetting,
} from '../api/calendar-setting';

const KEY = ['calendar-setting'] as const;

export const useCalendarSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCalendarSetting });

/**
 * PUT이라 enabled와 regionCode를 함께 보낸다.
 * beforeSend는 화면에는 바로 반영한 뒤 서버로 보내기 직전에 기다릴 일(예: 동의 기록)이다
 */
export function useUpdateCalendarSetting(
  beforeSend?: (body: { enabled: boolean }) => Promise<unknown>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Parameters<typeof updateCalendarSetting>[0]) => {
      await beforeSend?.(body);
      return updateCalendarSetting(body);
    },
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
