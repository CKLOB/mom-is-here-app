import type { CreateRoutineBody, Routine } from '@/entities/routine';

export type Persona = 'MOM' | 'DAD';

export type StartAiCallBody = {
  persona: Persona;
  cloneId?: number;
  voiceOwnerId?: number;
  personaId?: number;
  checkInCallId?: number;
  deviceCapabilities?: string[];
};

export type StartAiCallResponse = {
  callId: number;
  notice: string;
  connectUrl: string;
  ticket: string;
  ticketExpiresAt: string;
  context: string;
  voiceSource?: 'CLONED' | 'DEFAULT';
};

export type EndAiCallBody = { latenciesMs: number[]; bargeInCount: number };

export type ApiRequest = <T>(path: string, init: { method: 'POST'; body: unknown }) => Promise<T>;

export const startAiCall = (request: ApiRequest, body: StartAiCallBody) =>
  request<StartAiCallResponse>('/v1/ai-calls', { method: 'POST', body });

export const endAiCall = (request: ApiRequest, callId: number, body: EndAiCallBody) =>
  request<unknown>(`/v1/ai-calls/${callId}/end`, { method: 'POST', body });

export const registerAiCallTask = (request: ApiRequest, callId: number, body: CreateRoutineBody) =>
  request<Routine>(`/v1/ai-calls/${callId}/tasks`, { method: 'POST', body });
