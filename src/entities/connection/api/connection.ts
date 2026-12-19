import { request } from '@/shared/api';

export type RelationType = 'PARENT' | 'SIBLING' | 'FRIEND' | 'OTHER';

export type Connection = {
  id: number;
  counterpartMemberId: number;
  relationType: RelationType;
  canShareDaily: boolean;
  parentMemberId?: number | null;
  /** 상대가 정한 표시 이름 */
  displayName?: string | null;
};

export type Invite = {
  code: string;
  relationType: RelationType;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  expiresAt: string;
  /** 공유용 https 링크. 서버에 링크 도메인이 설정되지 않았으면 null */
  shareUrl?: string | null;
};

export const fetchConnections = () => request<Connection[]>('/v1/connections');

export const createInvite = (relationType: RelationType) =>
  request<Invite>('/v1/connections/invites', { method: 'POST', body: { relationType } });

export const acceptInvite = (code: string) =>
  request<Connection>(`/v1/connections/invites/${encodeURIComponent(code)}/accept`, {
    method: 'POST',
  });

export const rejectInvite = (code: string) =>
  request<void>(`/v1/connections/invites/${encodeURIComponent(code)}/reject`, { method: 'POST' });

export const deleteConnection = (id: number) =>
  request<void>(`/v1/connections/${id}`, { method: 'DELETE' });

export const updateSharePermission = (id: number, canShareDaily: boolean) =>
  request<Connection>(`/v1/connections/${id}`, { method: 'PATCH', body: { canShareDaily } });
