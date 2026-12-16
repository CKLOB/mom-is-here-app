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

type Page<T> = { content: T[] };

const SIZE = 50;

export const fetchTips = (keyword: string) => {
  const k = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : '';
  return request<Page<TipItem>>(`/v1/tips?page=0&size=${SIZE}${k}`).then((p) => p.content);
};

export const fetchSavedTips = () =>
  request<Page<TipItem>>(`/v1/tips/saved?page=0&size=${SIZE}`).then((p) => p.content);

export const createTip = (body: { title: string; body: string; source?: string }) =>
  request<TipItem>('/v1/tips', { method: 'POST', body });

export const saveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'PUT' });

export const unsaveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'DELETE' });

export const reportTip = (id: number, reason: string) =>
  request<unknown>(`/v1/tips/${id}/reports`, { method: 'POST', body: { reason } });
