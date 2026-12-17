import { request } from '@/shared/api';

export type GuideItem = { id: number; content: string; checked: boolean };

export type GuideSource = {
  title: string;
  /** 지식 분류. 예: 세탁, 청소 */
  category: string;
  sourceName: string;
  sourceUrl: string;
};

export type Guide = {
  id: number;
  title: string;
  /** 가이드를 받은 작업이나 가이드에서 만든 작업의 루틴 ID. 없을 수 있다 */
  routineTaskId?: number | null;
  /** 준비물 체크리스트 */
  supplies: GuideItem[];
  /** 단계별 안내. 순서대로 */
  steps: GuideItem[];
  /** 마친 뒤 확인할 항목 */
  checklist: GuideItem[];
  sources: GuideSource[];
  createdAt: string;
};

export type GuideRoutineCategory = 'LAUNDRY' | 'CLEANING' | 'RECYCLING' | 'OTHER';

/** question과 routineId 중 하나만 보낸다 */
export type CreateGuideBody = {
  question?: string;
  routineId?: number;
  /** 예: 원룸, 드럼 세탁기, 반려묘 */
  environment?: string;
  /** 예: 처음 해 봄, 지난번에 얼룩이 남음 */
  experience?: string;
};

/** 관련 생활 지식이 없으면 서버가 404를 준다 */
export const createGuide = (body: CreateGuideBody) =>
  request<Guide>('/v1/guides', { method: 'POST', body });

export const fetchGuide = (id: number) => request<Guide>(`/v1/guides/${id}`);

export const setGuideItemChecked = (guideId: number, itemId: number, checked: boolean) =>
  request<Guide>(`/v1/guides/${guideId}/items/${itemId}/check`, {
    method: 'PATCH',
    body: { checked },
  });

/** 가이드 제목으로 반복 작업(루틴)을 만들고 가이드에 연결한다 */
export const createRoutineFromGuide = (
  guideId: number,
  body: { category: GuideRoutineCategory; initialCycleDays: number },
) => request<unknown>(`/v1/guides/${guideId}/routine`, { method: 'POST', body });
