import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createCalendarEvent,
  deleteCalendarEvent,
  fetchMonth,
  fetchToday,
  updateCalendarEvent,
  type CalendarEventBody,
} from '../api/calendar';

const KEY = ['calendar-today'] as const;

export const useMonth = (year: number, month: number) =>
  useQuery({ queryKey: ['calendar-month', year, month], queryFn: () => fetchMonth(year, month) });

export const useToday = () => useQuery({ queryKey: KEY, queryFn: fetchToday });

export function useRefreshCalendar() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: KEY });
    qc.invalidateQueries({ queryKey: ['calendar-month'] });
    qc.invalidateQueries({ queryKey: ['briefing-today'] });
  };
}

export function useCreateEvent() {
  const refresh = useRefreshCalendar();
  return useMutation({ mutationFn: createCalendarEvent, onSuccess: refresh });
}

export function useDeleteEvent() {
  const refresh = useRefreshCalendar();
  return useMutation({ mutationFn: deleteCalendarEvent, onSuccess: refresh });
}

export function useUpdateEvent() {
  const refresh = useRefreshCalendar();
  return useMutation({
    mutationFn: ({ id, ...body }: Omit<CalendarEventBody, 'externalId'> & { id: number }) =>
      updateCalendarEvent(id, body),
    onSuccess: refresh,
  });
}
