import { request } from '@/shared/api';

export type ParentQuestion = {
  id: number;
  askerMemberId: number;
  parentMemberId: number;
  /** 질문 상대(보낸 질문은 부모, 받은 질문은 질문한 사람)의 표시 이름. 연결이 끊기면 없다 */
  displayName?: string | null;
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

export type AskParentBody = {
  parentMemberId: number;
  question: string;
  /** 이 질문을 꺼낸 AI 답변 메시지. 넘기면 부모 답장 화면에 AI 답변도 같이 보여 준다 */
  aiMessageId?: number;
};

export const askParent = (body: AskParentBody) =>
  request<ParentQuestion>('/v1/parent-questions', { method: 'POST', body });

export const answerQuestion = (
  id: number,
  body: { answer: string; addToFamilyKnowledge: boolean },
) => request<ParentQuestion>(`/v1/parent-questions/${id}/answer`, { method: 'POST', body });
