import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCalendarSetting,
  fetchWeatherRegions,
  updateCalendarSetting,
  type CalendarSetting,
} from '../api/calendar-setting';

const KEY = ['calendar-setting'] as const;

export const useCalendarSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCalendarSetting });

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

export const useWeatherRegions = () =>
  useQuery({ queryKey: ['weather-regions'], queryFn: fetchWeatherRegions, staleTime: Infinity });
