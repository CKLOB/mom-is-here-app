import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  acceptBusyDay,
  fetchLifePatterns,
  rejectBusyDay,
  setLifePatternsEnabled,
  type LifePatterns,
} from '../api/life-pattern';

const KEY = ['life-patterns'] as const;

export const useLifePatterns = () =>
  useQuery({ queryKey: KEY, queryFn: fetchLifePatterns, retry: false });

export function useRefreshLifePatterns() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: KEY });
}

export function useLifePatternActions() {
  const qc = useQueryClient();
  const save = (data: LifePatterns) => qc.setQueryData(KEY, data);
  const refreshRoutines = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['routines'] }),
      qc.invalidateQueries({ queryKey: ['calendar-month'] }),
      qc.invalidateQueries({ queryKey: ['briefing-today'] }),
    ]);

  const acceptBusy = useMutation({
    mutationFn: acceptBusyDay,
    onSuccess: (data) => {
      save(data);
      void refreshRoutines();
    },
    onError: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  const rejectBusy = useMutation({
    mutationFn: rejectBusyDay,
    onSuccess: save,
    onError: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  const setEnabled = useMutation({
    mutationFn: setLifePatternsEnabled,
    onSuccess: (data) => {
      save(data);
      void qc.invalidateQueries({ queryKey: ['routines'] });
    },
  });

  return { acceptBusy, rejectBusy, setEnabled };
}
