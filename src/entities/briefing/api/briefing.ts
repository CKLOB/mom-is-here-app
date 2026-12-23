import { request } from '@/shared/api';

export type BriefingItem = {
  id: number;
  sourceType: 'ROUTINE' | 'CALENDAR' | 'WEATHER' | 'AI';
  title: string;
  reason: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'ACCEPTED' | 'EXCLUDED' | 'MODIFIED';
  note?: string | null;
};

export type BriefingSummary = { summary: string | null; aiGenerated: boolean };

export const fetchTodayBriefing = () => request<BriefingItem[]>('/v1/briefings/today');

export const fetchTodaySummary = () => request<BriefingSummary>('/v1/briefings/today/summary');

export const acceptBriefingItem = (id: number) =>
  request<BriefingItem>(`/v1/briefings/items/${id}/accept`, { method: 'POST' });

export const excludeBriefingItem = (id: number) =>
  request<BriefingItem>(`/v1/briefings/items/${id}/exclude`, { method: 'POST' });

export const modifyBriefingItem = (id: number, note: string) =>
  request<BriefingItem>(`/v1/briefings/items/${id}`, { method: 'PATCH', body: { note } });
