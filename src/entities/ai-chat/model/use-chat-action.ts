import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { runChatAction, type ChatAction, type ChatActionCommand } from '../api/ai-chat';

const LIFE_KEYS = [
  ['routines'],
  ['calendar-month'],
  ['calendar-today'],
  ['briefing-today'],
  ['shopping'],
  ['life-patterns'],
] as const;

const refreshLife = (qc: QueryClient) =>
  Promise.all(LIFE_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey })));

export const hasDoneAction = (actions?: ChatAction[]) =>
  !!actions?.some((a) => a.status === 'DONE');

export function useRefreshLifeData() {
  const qc = useQueryClient();
  return useCallback(() => refreshLife(qc), [qc]);
}

export function useChatAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ actionId, command }: { actionId: number; command: ChatActionCommand }) =>
      runChatAction(actionId, command),
    onSettled: () =>
      Promise.all([refreshLife(qc), qc.invalidateQueries({ queryKey: ['ai-chat'] })]),
  });
}
