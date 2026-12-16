import { request } from '@/shared/api';

export type AiStyleCode = 'GENTLE' | 'METICULOUS' | 'CHEERFUL' | 'PRACTICAL';

export type AiStyle = { style: AiStyleCode; label: string };

export const fetchAiStyle = () => request<AiStyle>('/v1/ai/style');

export const updateAiStyle = (style: AiStyleCode) =>
  request<AiStyle>('/v1/ai/style', { method: 'PUT', body: { style } });
