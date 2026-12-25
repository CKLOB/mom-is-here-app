import { request } from '@/shared/api';

export type MemoryKind = 'FOOD_AVOID' | 'FOOD_LIKE' | 'HOME_TYPE' | 'WASHER' | 'COOKTOP';

export type AiMemory = {
  memoryId: number;
  kind: MemoryKind | (string & {});
  value: string;
  text: string;
  rememberedAt: string;
};

export type CallMemo = {
  callId: number;
  calledAt: string;
  summary: string;
  decisions: string[];
};

export const fetchMemories = () => request<AiMemory[]>('/v1/ai-memories');

export const deleteMemory = (memoryId: number) =>
  request<void>(`/v1/ai-memories/${memoryId}`, { method: 'DELETE' });

export const deleteAllMemories = () => request<void>('/v1/ai-memories', { method: 'DELETE' });

export const fetchCallMemos = () => request<CallMemo[]>('/v1/ai-calls/summaries');

export const deleteCallMemo = (callId: number) =>
  request<void>(`/v1/ai-calls/${callId}/summary`, { method: 'DELETE' });
