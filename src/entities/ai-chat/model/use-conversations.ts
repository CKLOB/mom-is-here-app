import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteConversation, fetchConversations } from '../api/ai-chat';
import { useConversation } from './conversation';

export const CONVERSATIONS_KEY = ['ai-chat', 'conversations'] as const;

export const useConversations = (enabled: boolean) =>
  useInfiniteQuery({
    queryKey: CONVERSATIONS_KEY,
    queryFn: ({ pageParam }) => fetchConversations(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.hasNext ? (last.nextCursor ?? undefined) : undefined),
    enabled,
  });

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_r, id) => {
      const state = useConversation.getState();
      if (state.conversationId === id) state.setConversationId(null);
      qc.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    },
  });
}
