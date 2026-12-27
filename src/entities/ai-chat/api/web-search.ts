import { request } from '@/shared/api';

export type WebSearchSetting = { enabled: boolean; available: boolean };

export const fetchWebSearch = () => request<WebSearchSetting>('/v1/ai/web-search');

export const updateWebSearch = (enabled: boolean) =>
  request<WebSearchSetting>('/v1/ai/web-search', { method: 'PUT', body: { enabled } });
