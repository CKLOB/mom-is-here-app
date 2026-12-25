import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LIVE } from '@/shared/lib/query';

import {
  answerQuestion,
  askParent,
  deleteQuestion,
  fetchReceivedQuestions,
  fetchSentQuestions,
  type ParentQuestion,
} from '../api/parent-question';

const SENT = ['parent-questions', 'sent'] as const;
const RECEIVED = ['parent-questions', 'received'] as const;

export const useSentQuestions = () =>
  useQuery({ queryKey: SENT, queryFn: fetchSentQuestions, ...LIVE });

export const useReceivedQuestions = () =>
  useQuery({ queryKey: RECEIVED, queryFn: fetchReceivedQuestions, ...LIVE });

export function useAskParent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: askParent,
    onSuccess: () => qc.invalidateQueries({ queryKey: SENT }),
  });
}

export function useAnswerQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      answer,
      addToFamilyKnowledge,
    }: {
      id: number;
      answer: string;
      addToFamilyKnowledge: boolean;
    }) => answerQuestion(id, { answer, addToFamilyKnowledge }),
    onMutate: async ({ id, answer }) => {
      await qc.cancelQueries({ queryKey: RECEIVED });
      const prev = qc.getQueryData<ParentQuestion[]>(RECEIVED);
      qc.setQueryData<ParentQuestion[]>(RECEIVED, (list) =>
        list?.map((q) =>
          q.id === id ? { ...q, parentAnswer: answer, answeredAt: new Date().toISOString() } : q,
        ),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(RECEIVED, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['parent-questions'] }),
  });
}

export function useDeleteQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteQuestion,
    onSettled: () => qc.invalidateQueries({ queryKey: SENT }),
  });
}
