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
