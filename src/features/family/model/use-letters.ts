import { useMemo } from 'react';

import type { Question } from '@/entities/demo';
import {
  useReceivedQuestions,
  useSentQuestions,
  type ParentQuestion,
} from '@/entities/parent-question';
import { useT, type MessageShape } from '@/shared/lib/i18n';

import { messages } from './messages';
import { usePeople } from './use-people';

type T = MessageShape<(typeof messages)['ko']>;

const label = (iso: string, t: T) => {
  const d = new Date(iso);
  return t.date(d.getMonth() + 1, d.getDate());
};

function toQuestion(q: ParentQuestion, t: T, to: string, from?: string): Question {
  const answered = !!q.parentAnswer;
  return {
    id: String(q.id),
    to,
    from,
    text: q.question,
    status: answered ? 'answered' : 'waiting',
    asked: label(q.answeredAt ?? q.createdAt, t),
    answer: q.parentAnswer ?? undefined,
    addedToFamily: !!q.familyRecipeId,
  };
}

export function useSentLetters() {
  const q = useSentQuestions();
  const t = useT(messages);
  const { people } = usePeople();
  const letters = useMemo(() => {
    const names = new Map(people.map((p) => [p.memberId, p.name]));
    return (q.data ?? []).map((x) =>
      toQuestion(x, t, x.displayName?.trim() || names.get(x.parentMemberId) || t.parent),
    );
  }, [q.data, people, t]);
  return { letters, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}

export function useReceivedLetters() {
  const q = useReceivedQuestions();
  const t = useT(messages);
  const letters = useMemo(
    () => (q.data ?? []).map((x) => toQuestion(x, t, '', x.displayName?.trim() || undefined)),
    [q.data, t],
  );
  return { letters, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}
