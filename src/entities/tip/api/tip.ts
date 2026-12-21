import { request } from '@/shared/api';

export type TipItem = {
  id: number;
  memberId: number;
  title: string;
  body: string;
  source?: string | null;
  /** PENDING: 운영자 검토 중, PUBLISHED: 게시됨, HIDDEN: 숨김 */
  reviewStatus: 'PENDING' | 'PUBLISHED' | 'HIDDEN';
  unverified: boolean;
  createdAt: string;
};

/** 내가 쓴 팁: 검토 상태와 관계없이 모두 오고, 숨김이면 사유가 함께 온다 */
export type MyTipItem = TipItem & { hiddenReason: string | null; savedCount: number };

type Page<T> = { content: T[] };

const SIZE = 50;

export const fetchTips = (keyword: string) => {
  const k = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : '';
  return request<Page<TipItem>>(`/v1/tips?page=0&size=${SIZE}${k}`).then((p) => p.content);
};

export const fetchSavedTips = () =>
  request<Page<TipItem>>(`/v1/tips/saved?page=0&size=${SIZE}`).then((p) => p.content);

export const fetchMyTips = () =>
  request<Page<MyTipItem>>(`/v1/tips/mine?page=0&size=${SIZE}`).then((p) => p.content);

export const deleteTip = (id: number) => request<void>(`/v1/tips/${id}`, { method: 'DELETE' });

export const createTip = (body: { title: string; body: string; source?: string }) =>
  request<TipItem>('/v1/tips', { method: 'POST', body });

export const saveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'PUT' });

export const unsaveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'DELETE' });

export const reportTip = (id: number, reason: string) =>
  request<unknown>(`/v1/tips/${id}/reports`, { method: 'POST', body: { reason } });
