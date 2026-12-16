import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { acceptInvite, createInvite, fetchConnections, rejectInvite } from '../api/connection';

const KEY = ['connections'] as const;

export const useConnections = () => useQuery({ queryKey: KEY, queryFn: fetchConnections });

export function useInviteActions() {
  const qc = useQueryClient();
  return {
    create: useMutation({ mutationFn: createInvite }),
    accept: useMutation({
      mutationFn: acceptInvite,
      onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    }),
    reject: useMutation({ mutationFn: rejectInvite }),
  };
}
