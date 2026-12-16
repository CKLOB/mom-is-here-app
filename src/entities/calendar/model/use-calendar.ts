import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCalendarEvent, fetchToday } from '../api/calendar';

const KEY = ['calendar-today'] as const;

export const useToday = () => useQuery({ queryKey: KEY, queryFn: fetchToday });

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCalendarEvent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      // 일정이 바뀌면 오늘 브리핑에도 영향을 줄 수 있다
      qc.invalidateQueries({ queryKey: ['briefing-today'] });
    },
  });
}
