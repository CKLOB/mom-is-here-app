import { useMemo } from 'react';

import type { Question } from '@/entities/demo';
import {
  useReceivedQuestions,
  useSentQuestions,
  type ParentQuestion,
} from '@/entities/parent-question';

import { usePeople } from './use-people';

const label = (iso: string) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

function toQuestion(q: ParentQuestion, to: string, from?: string): Question {
  const answered = !!q.parentAnswer;
  return {
    id: String(q.id),
    to,
    from,
    text: q.question,
    status: answered ? 'answered' : 'waiting',
    asked: label(q.answeredAt ?? q.createdAt),
    answer: q.parentAnswer ?? undefined,
    addedToFamily: !!q.familyRecipeId,
  };
}

/** 내가 부모에게 보낸 질문 */
export function useSentLetters() {
  const q = useSentQuestions();
  const { people } = usePeople();
  const letters = useMemo(() => {
    const names = new Map(people.map((p) => [p.memberId, p.name]));
    return (q.data ?? []).map((x) =>
      toQuestion(x, x.displayName?.trim() || names.get(x.parentMemberId) || '부모님'),
    );
  }, [q.data, people]);
  return { letters, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}

/** 내가 부모로서 받은 질문. 'to'는 나라서 빈 문자열이고, 보낸 사람 이름은 'from'에 둔다 */
export function useReceivedLetters() {
  const q = useReceivedQuestions();
  const letters = useMemo(
    () => (q.data ?? []).map((x) => toQuestion(x, '', x.displayName?.trim() || undefined)),
    [q.data],
  );
  return { letters, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}
