import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchClones, requestClone, type ParentLabel } from '../api/clone';

const KEY = ['clones'] as const;

export const useClones = () => useQuery({ queryKey: KEY, queryFn: fetchClones });

export function useRequestClone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: requestClone,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const parentName = (label: ParentLabel) => (label === 'DAD' ? '아빠' : '엄마');
