import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { ApiError } from '@/shared/api';

import {
  fetchMessages,
  sendMessage,
  startConversation,
  type ChatMessage,
  type SendChatBody,
} from '../api/ai-chat';
import { chatErrorMessage } from '../lib/error';
import { resolvePartner, useConversation, type ChatPartner } from './conversation';
import { hasDoneAction, useRefreshLifeData } from './use-chat-action';
import { CONVERSATIONS_KEY } from './use-conversations';

const CALLING_REFRESH_MS = 5000;

const isAiCalling = (list?: ChatMessage[]) =>
  !!list?.some((m) =>
    m.actions?.some((a) => a.status === 'WAITING_DEVICE' && a.actionId != null && !a.device),
  );

const messagesKey = (conversationId: number | null) =>
  ['ai-chat', conversationId, 'messages'] as const;

export type PendingQuestion = {
  key: string;
  question: string;
  requestId: string;
  wakeUpProposalId?: number;
  error?: string;
  answer?: { id: number; conversationId: number };
};

const newRequestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;

export function useConversationPartner(): ChatPartner | undefined {
  const conversationId = useConversation((s) => s.conversationId);
  const local = useConversation((s) =>
    s.conversationId == null ? undefined : s.partners[s.conversationId],
  );
  const first = useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () => fetchMessages(conversationId!),
    enabled: conversationId != null,
  }).data?.find((m) => m.role === 'ASSISTANT');
  if (conversationId == null) return undefined;
  return resolvePartner(first, local);
}

export function useAiChat({
  cloneId,
  personaId,
  deviceCapabilities,
}: { cloneId?: number; personaId?: number; deviceCapabilities?: () => Promise<string[]> } = {}) {
  const qc = useQueryClient();
  const conversationId = useConversation((s) => s.conversationId);
  const setConversationId = useConversation((s) => s.setConversationId);
  const setPartner = useConversation((s) => s.setPartner);
  const refreshLife = useRefreshLifeData();
  const [pending, setPending] = useState<PendingQuestion[]>([]);

  const messages = useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () => fetchMessages(conversationId!),
    enabled: conversationId != null,
    refetchInterval: (q) => (isAiCalling(q.state.data) ? CALLING_REFRESH_MS : false),
  });

  const gone =
    messages.error instanceof ApiError &&
    (messages.error.status === 403 || messages.error.status === 404);
  useEffect(() => {
    if (gone) setConversationId(null);
  }, [gone, setConversationId]);

  const send = useMutation({
    mutationFn: async (sent: SendChatBody) => {
      const id = useConversation.getState().conversationId;
      const body = { ...sent, deviceCapabilities: await deviceCapabilities?.() };
      return id == null ? startConversation(body) : sendMessage(id, body);
    },
    onSuccess: (answer, { question, cloneId, personaId, requestId }) => {
      const { id, conversationId } = answer;
      setPending((list) =>
        list.map((p) => (p.requestId === requestId ? { ...p, answer: { id, conversationId } } : p)),
      );
      setPartner(
        answer.conversationId,
        personaId != null
          ? { kind: 'persona', personaId }
          : { kind: cloneId != null ? 'clone' : 'basic' },
      );
      setConversationId(answer.conversationId);
      const key = messagesKey(answer.conversationId);
      const asked: ChatMessage = {
        ...answer,
        id: -answer.id,
        role: 'USER',
        content: question,
        sources: [],
        familySources: [],
        suggestedTasks: [],
        askParent: null,
        actions: [],
      };
      qc.setQueryData<ChatMessage[]>(key, (list) => [...(list ?? []), asked, answer]);
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
      if (hasDoneAction(answer.actions)) void refreshLife();
    },
  });

  const shown = conversationId == null ? [] : (messages.data ?? []);
  const waiting = pending.filter(
    ({ answer }) =>
      !answer ||
      (answer.conversationId === conversationId && !shown.some((m) => m.id === answer.id)),
  );
  const sending = waiting.some((p) => !p.error);

  const submit = async (
    question: string,
    requestId: string,
    wakeUpProposalId?: number,
  ): Promise<ChatMessage | undefined> => {
    const q = question.trim();
    if (!q || sending) return;
    const key = `q${Date.now()}`;
    setPending((list) => [
      ...list.filter((p) => !p.answer),
      { key, question: q, requestId, wakeUpProposalId },
    ]);
    try {
      return await send.mutateAsync({
        question: q,
        cloneId,
        personaId,
        requestId,
        wakeUpProposalId,
      });
    } catch (e) {
      const error = chatErrorMessage(e);
      setPending((list) => list.map((p) => (p.key === key ? { ...p, error } : p)));
    }
  };

  const ask = (question: string, wakeUpProposalId?: number) =>
    submit(question, newRequestId(), wakeUpProposalId);

  const discard = (key: string) => setPending((list) => list.filter((p) => p.key !== key));

  const retry = (key: string) => {
    const failed = pending.find((p) => p.key === key);
    if (!failed || sending) return;
    discard(key);
    return submit(failed.question, failed.requestId, failed.wakeUpProposalId);
  };

  const open = (id: number) => {
    setConversationId(id);
    setPending([]);
  };

  const reset = () => {
    setConversationId(null);
    setPending([]);
  };

  return {
    conversationId,
    messages: shown,
    isLoading: conversationId != null && messages.isPending,
    loadError: messages.isError && !gone,
    refetch: messages.refetch,
    pending: waiting,
    sending,
    ask,
    retry,
    discard,
    open,
    reset,
  };
}
