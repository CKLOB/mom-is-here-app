import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LIVE } from '@/shared/lib/query';

import {
  acceptInvite,
  createInvite,
  deleteConnection,
  fetchConnections,
  rejectInvite,
  updateSharePermission,
  type Connection,
} from '../api/connection';

const KEY = ['connections'] as const;

export const useConnections = () => useQuery({ queryKey: KEY, queryFn: fetchConnections, ...LIVE });

export function useInviteActions() {
  const qc = useQueryClient();
  return {
    create: useMutation({
      mutationFn: createInvite,
      onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    }),
    accept: useMutation({
      mutationFn: acceptInvite,
      onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    }),
    reject: useMutation({ mutationFn: rejectInvite }),
  };
}

export function useConnectionActions() {
  const qc = useQueryClient();
  const optimistic = async (change: (list: Connection[]) => Connection[]) => {
    await qc.cancelQueries({ queryKey: KEY });
    const prev = qc.getQueryData<Connection[]>(KEY);
    qc.setQueryData<Connection[]>(KEY, (list) => (list ? change(list) : list));
    return { prev };
  };
  const rollback = (ctx?: { prev?: Connection[] }) => {
    if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
  };
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });

  return {
    remove: useMutation({
      mutationFn: deleteConnection,
      onMutate: (id: number) => optimistic((list) => list.filter((c) => c.id !== id)),
      onError: (_e, _id, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
    setShare: useMutation({
      mutationFn: ({ id, canShareDaily }: { id: number; canShareDaily: boolean }) =>
        updateSharePermission(id, canShareDaily),
      onMutate: ({ id, canShareDaily }) =>
        optimistic((list) => list.map((c) => (c.id === id ? { ...c, canShareDaily } : c))),
      onError: (_e, _v, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
  };
}
