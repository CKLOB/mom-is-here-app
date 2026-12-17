import { request } from '@/shared/api';

export type ParentLabel = 'MOM' | 'DAD';

export type CloneStatus =
  'INVITED' | 'CONSENTED' | 'INTERVIEWING' | 'REVIEWING' | 'ACTIVE' | 'RELEASED';

export type Clone = {
  id: number;
  childMemberId: number;
  parentMemberId: number;
  /** 부모 호칭. AI가 부모 발언의 출처를 밝힐 때 쓴다 */
  parentLabel: ParentLabel;
  status: CloneStatus;
  createdAt: string;
  updatedAt: string;
};

export const fetchClones = () => request<Clone[]>('/v1/ai-clones');

export const requestClone = (body: { connectionId: number; parentLabel: ParentLabel }) =>
  request<Clone>('/v1/ai-clones', { method: 'POST', body });

export type CloneCategory = 'LIFESTYLE' | 'ADVICE' | 'EXPRESSION';

export type InterviewQuestion = {
  no: number;
  category: CloneCategory;
  question: string;
  /** 부모가 쓴 답변. 아직 답하지 않았으면 null */
  answer?: string | null;
};

export type CloneInterview = {
  cloneId: number;
  status: CloneStatus;
  questions: InterviewQuestion[];
};

export type ProfileItem = {
  id: number;
  category: CloneCategory;
  /** 부모 답변에서 그대로 옮긴 구절. 부모의 실제 발언 */
  quote: string;
  /** AI가 쓴 요약. 부모의 발언이 아님 */
  aiSummary: string;
  questionNo: number;
};

export type CloneProfile = {
  cloneId: number;
  status: CloneStatus;
  /** 부모가 검토할 초안 */
  draftItems: ProfileItem[];
  /** 부모가 승인해 AI 답변에 쓰는 항목 */
  approvedItems: ProfileItem[];
};

const base = (id: number) => `/v1/ai-clones/${id}`;

/** 부모가 클론 생성에 동의한다(부모의 CLONE 동의가 먼저 있어야 한다) */
export const consentClone = (id: number) =>
  request<Clone>(`${base(id)}/consent`, { method: 'POST' });

export const fetchInterview = (id: number) => request<CloneInterview>(`${base(id)}/interview`);

export const answerInterview = (id: number, no: number, answer: string) =>
  request<unknown>(`${base(id)}/interview/answers/${no}`, { method: 'PUT', body: { answer } });

export const fetchProfile = (id: number) => request<CloneProfile>(`${base(id)}/profile`);

/** 인터뷰 답변을 AI가 정리해 검토할 초안을 만든다 */
export const generateProfile = (id: number) =>
  request<CloneProfile>(`${base(id)}/profile`, { method: 'POST' });

/** 고른 항목만 승인하고 클론을 활성화한다 */
export const approveProfile = (id: number, itemIds: number[]) =>
  request<CloneProfile>(`${base(id)}/approve`, { method: 'POST', body: { itemIds } });

/** 자녀나 부모가 클론을 해제한다. 인터뷰 답변과 프로필이 지워진다 */
export const releaseClone = (id: number) =>
  request<unknown>(`${base(id)}/release`, { method: 'POST' });
