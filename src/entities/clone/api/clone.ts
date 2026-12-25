import { request } from '@/shared/api';

export type ParentLabel = 'MOM' | 'DAD';

export type CloneStatus =
  'INVITED' | 'CONSENTED' | 'INTERVIEWING' | 'REVIEWING' | 'ACTIVE' | 'RELEASED';

export type Clone = {
  id: number;
  childMemberId: number;
  parentMemberId: number;
  parentLabel: ParentLabel;
  status: CloneStatus;
  createdAt: string;
  updatedAt: string;
  enabled?: boolean;
};

export const isUsableClone = (c: Clone) => c.status === 'ACTIVE' && c.enabled !== false;

export const fetchClones = () => request<Clone[]>('/v1/ai-clones');

export const requestClone = (body: { connectionId: number; parentLabel: ParentLabel }) =>
  request<Clone>('/v1/ai-clones', { method: 'POST', body });

export type CloneCategory = 'LIFESTYLE' | 'ADVICE' | 'EXPRESSION';

export type InterviewQuestion = {
  no: number;
  category: CloneCategory;
  question: string;
  answer?: string | null;
  pending?: boolean;
};

export type CloneInterview = {
  cloneId: number;
  status: CloneStatus;
  questions: InterviewQuestion[];
};

export type ProfileItem = {
  id: number;
  category: CloneCategory;
  quote: string;
  aiSummary: string;
  questionNo: number;
};

export type CloneProfile = {
  cloneId: number;
  status: CloneStatus;
  draftItems: ProfileItem[];
  approvedItems: ProfileItem[];
};

const base = (id: number) => `/v1/ai-clones/${id}`;

export const consentClone = (id: number) =>
  request<Clone>(`${base(id)}/consent`, { method: 'POST' });

export const fetchInterview = (id: number) => request<CloneInterview>(`${base(id)}/interview`);

export const answerInterview = (id: number, no: number, answer: string) =>
  request<unknown>(`${base(id)}/interview/answers/${no}`, { method: 'PUT', body: { answer } });

export const fetchProfile = (id: number) => request<CloneProfile>(`${base(id)}/profile`);

export const generateProfile = (id: number) =>
  request<CloneProfile>(`${base(id)}/profile`, { method: 'POST' });

export const approveProfile = (id: number, itemIds: number[]) =>
  request<CloneProfile>(`${base(id)}/approve`, { method: 'POST', body: { itemIds } });

export const setCloneEnabled = (id: number, enabled: boolean) =>
  request<Clone>(`${base(id)}/enabled`, { method: 'PUT', body: { enabled } });

export const releaseClone = (id: number) =>
  request<unknown>(`${base(id)}/release`, { method: 'POST' });
