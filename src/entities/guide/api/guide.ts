import { request } from '@/shared/api';

export type GuideItem = { id: number; content: string; checked: boolean };

export type GuideSource = {
  title: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
};

export type Guide = {
  id: number;
  title: string;
  routineTaskId?: number | null;
  supplies: GuideItem[];
  steps: GuideItem[];
  checklist: GuideItem[];
  sources: GuideSource[];
  createdAt: string;
};

export type GuideRoutineCategory = 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';

export type CreateGuideBody = {
  question?: string;
  routineId?: number;
  environment?: string;
  experience?: string;
};

export const createGuide = (body: CreateGuideBody) =>
  request<Guide>('/v1/guides', { method: 'POST', body });

export const fetchGuide = (id: number) => request<Guide>(`/v1/guides/${id}`);

export const setGuideItemChecked = (guideId: number, itemId: number, checked: boolean) =>
  request<Guide>(`/v1/guides/${guideId}/items/${itemId}/check`, {
    method: 'PATCH',
    body: { checked },
  });

export const createRoutineFromGuide = (
  guideId: number,
  body: { category: GuideRoutineCategory; initialCycleDays: number },
) => request<unknown>(`/v1/guides/${guideId}/routine`, { method: 'POST', body });
