import { request } from '@/shared/api';

export type TipItem = {
  id: number;
  memberId: number;
  title: string;
  body: string;
  source?: string | null;
  reviewStatus: 'PENDING' | 'PUBLISHED' | 'HIDDEN';
  unverified: boolean;
  createdAt: string;
};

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

export type TipBody = { title: string; body: string; source?: string };

export const createTip = (body: TipBody) => request<TipItem>('/v1/tips', { method: 'POST', body });

export const updateTip = (id: number, body: TipBody) =>
  request<TipItem>(`/v1/tips/${id}`, { method: 'PUT', body });

export const saveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'PUT' });

export const unsaveTip = (id: number) => request<void>(`/v1/tips/${id}/save`, { method: 'DELETE' });

export const reportTip = (id: number, reason: string) =>
  request<unknown>(`/v1/tips/${id}/reports`, { method: 'POST', body: { reason } });
