import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { retryTransient } from '@/shared/api';

import {
  fetchCalendarSetting,
  fetchWeatherRegions,
  updateCalendarSetting,
  type CalendarSetting,
} from '../api/calendar-setting';

const KEY = ['calendar-setting'] as const;

export const useCalendarSetting = () => useQuery({ queryKey: KEY, queryFn: fetchCalendarSetting });

/**
 * 미리 캐시를 바꿨다가 실패하면 되돌리지 않는다. 휴대폰 캘린더 권한이 꺼져 앱이 연동을 끄는데
 * 저장이 실패하면, 되돌린 '켜짐'을 서버 값으로 받아 다시 켜고 → 권한이 없어 다시 끄고 → 또 실패하는 일이 반복됐다.
 * 저장이 끝난 뒤에만 캐시를 바꾼다.
 */
export function useUpdateCalendarSetting(
  beforeSend?: (body: { enabled: boolean }) => Promise<unknown>,
) {
  const qc = useQueryClient();
  return useMutation({
    ...retryTransient,
    mutationFn: async (body: Parameters<typeof updateCalendarSetting>[0]) => {
      await beforeSend?.(body);
      return updateCalendarSetting(body);
    },
    onSuccess: (saved) => qc.setQueryData<CalendarSetting>(KEY, saved),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useWeatherRegions = () =>
  useQuery({ queryKey: ['weather-regions'], queryFn: fetchWeatherRegions, staleTime: Infinity });
