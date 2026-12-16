import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

/** 연결 해제·공유 허용 변경. 목록을 먼저 바꾸고, 실패하면 되돌린다 */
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
