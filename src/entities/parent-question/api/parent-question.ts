import { request } from '@/shared/api';

export type ParentQuestion = {
  id: number;
  askerMemberId: number;
  parentMemberId: number;
  displayName?: string | null;
  question: string;
  aiAnswer?: string | null;
  parentAnswer?: string | null;
  answeredAt?: string | null;
  familyRecipeId?: number | null;
  createdAt: string;
};

export const fetchSentQuestions = () => request<ParentQuestion[]>('/v1/parent-questions/sent');

export const fetchReceivedQuestions = () =>
  request<ParentQuestion[]>('/v1/parent-questions/received');

export type AskParentBody = {
  parentMemberId: number;
  question: string;
  aiMessageId?: number;
};

export const askParent = (body: AskParentBody) =>
  request<ParentQuestion>('/v1/parent-questions', { method: 'POST', body });

export const answerQuestion = (
  id: number,
  body: { answer: string; addToFamilyKnowledge: boolean },
) => request<ParentQuestion>(`/v1/parent-questions/${id}/answer`, { method: 'POST', body });

export const deleteQuestion = (id: number) =>
  request<void>(`/v1/parent-questions/${id}`, { method: 'DELETE' });
