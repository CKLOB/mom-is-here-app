import { request } from '@/shared/api';

export type ParentQuestion = {
  id: number;
  askerMemberId: number;
  parentMemberId: number;
  question: string;
  aiAnswer?: string | null;
  parentAnswer?: string | null;
  answeredAt?: string | null;
  /** 부모가 가족 노하우로 남기면 만들어진 가족 레시피·팁 id */
  familyRecipeId?: number | null;
  createdAt: string;
};

export const fetchSentQuestions = () => request<ParentQuestion[]>('/v1/parent-questions/sent');

export const fetchReceivedQuestions = () =>
  request<ParentQuestion[]>('/v1/parent-questions/received');

export const askParent = (body: { parentMemberId: number; question: string }) =>
  request<ParentQuestion>('/v1/parent-questions', { method: 'POST', body });

export const answerQuestion = (
  id: number,
  body: { answer: string; addToFamilyKnowledge: boolean },
) => request<ParentQuestion>(`/v1/parent-questions/${id}/answer`, { method: 'POST', body });
