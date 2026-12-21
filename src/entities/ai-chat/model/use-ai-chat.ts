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
import { useConversation } from './conversation';
import { CONVERSATIONS_KEY } from './use-conversations';

const messagesKey = (conversationId: number | null) =>
  ['ai-chat', conversationId, 'messages'] as const;

/** 답을 기다리거나 받지 못한 질문. 서버 목록에 들어가기 전까지 화면에만 있다 */
export type PendingQuestion = {
  key: string;
  question: string;
  /** 있으면 실패한 질문. 다시 보내거나 지울 수 있다 */
  error?: string;
};

/** 저장된 대화를 이어서 묻고 답한다. 대화가 없으면 첫 질문으로 새 대화를 만든다 */
export function useAiChat({ cloneId, personaId }: { cloneId?: number; personaId?: number } = {}) {
  const qc = useQueryClient();
  const conversationId = useConversation((s) => s.conversationId);
  const setConversationId = useConversation((s) => s.setConversationId);
  const [pending, setPending] = useState<PendingQuestion[]>([]);

  const messages = useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () => fetchMessages(conversationId!),
    enabled: conversationId != null,
  });

  // 지워졌거나 다른 계정의 대화면 새 대화로 시작한다
  const gone =
    messages.error instanceof ApiError &&
    (messages.error.status === 403 || messages.error.status === 404);
  useEffect(() => {
    if (gone) setConversationId(null);
  }, [gone, setConversationId]);

  const send = useMutation({
    mutationFn: ({ question }: Pick<SendChatBody, 'question'>) => {
      const id = useConversation.getState().conversationId;
      const body = { question, cloneId, personaId };
      return id == null ? startConversation(body) : sendMessage(id, body);
    },
    // 화면을 떠나도 받은 답은 목록에 남긴다. 질문은 서버 목록을 다시 받을 때까지 임시로 붙인다
    onSuccess: (answer, { question }) => {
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
      };
      qc.setQueryData<ChatMessage[]>(key, (list) => [...(list ?? []), asked, answer]);
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    },
  });

  const sending = pending.some((p) => !p.error);

  /** 질문을 보낸다. 앞 질문의 답을 기다리는 중이면 보내지 않는다. 받은 답을 돌려준다 */
  const ask = async (question: string): Promise<ChatMessage | undefined> => {
    const q = question.trim();
    if (!q || sending) return;
    const key = `q${Date.now()}`;
    setPending((list) => [...list, { key, question: q }]);
    try {
      const answer = await send.mutateAsync({ question: q });
      setPending((list) => list.filter((p) => p.key !== key));
      return answer;
    } catch (e) {
      const error = chatErrorMessage(e);
      setPending((list) => list.map((p) => (p.key === key ? { ...p, error } : p)));
    }
  };

  /** 실패한 질문을 지운다 */
  const discard = (key: string) => setPending((list) => list.filter((p) => p.key !== key));

  /** 실패한 질문을 다시 보낸다 */
  const retry = (key: string) => {
    const failed = pending.find((p) => p.key === key);
    if (!failed || sending) return;
    discard(key);
    return ask(failed.question);
  };

  /** 지난 대화를 열어 이어서 묻는다 */
  const open = (id: number) => {
    setConversationId(id);
    setPending([]);
  };

  /** 다음 질문부터 새 대화로 시작한다 */
  const reset = () => {
    setConversationId(null);
    setPending([]);
  };

  return {
    conversationId,
    messages: conversationId == null ? [] : (messages.data ?? []),
    isLoading: conversationId != null && messages.isPending,
    loadError: messages.isError && !gone,
    refetch: messages.refetch,
    pending,
    sending,
    ask,
    retry,
    discard,
    open,
    reset,
  };
}
