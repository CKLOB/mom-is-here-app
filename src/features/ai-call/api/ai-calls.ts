/** server CallPersona enum 그대로 (대소문자 구분) */
import type { CreateRoutineBody, Routine } from '@/entities/routine';

export type Persona = 'MOM' | 'DAD';

export type StartAiCallBody = {
  persona: Persona;
  cloneId?: number;
  voiceOwnerId?: number;
  /** 내가 만든 AI 엄마 */
  personaId?: number;
  /** 안부 전화를 받아서 시작할 때 그 요청 ID */
  checkInCallId?: number;
};

export type StartAiCallResponse = {
  callId: number;
  notice: string;
  /** wss://.../v1/calls */
  connectUrl: string;
  /** 1회용 HS256 JWT. 60초 안에 연결 */
  ticket: string;
  ticketExpiresAt: string;
  /** 통화 맥락 JSON 문자열. 파싱·재직렬화 금지 */
  context: string;
};

export type EndAiCallBody = { latenciesMs: number[]; bargeInCount: number };

/** 인증 헤더·base URL을 붙여 JSON을 주고받는 함수. 앱의 API 클라이언트가 만들어 주입한다. */
export type ApiRequest = <T>(path: string, init: { method: 'POST'; body: unknown }) => Promise<T>;

export const startAiCall = (request: ApiRequest, body: StartAiCallBody) =>
  request<StartAiCallResponse>('/v1/ai-calls', { method: 'POST', body });

export const endAiCall = (request: ApiRequest, callId: number, body: EndAiCallBody) =>
  request<unknown>(`/v1/ai-calls/${callId}/end`, { method: 'POST', body });

/** 사용자가 확인한 작업 후보만 등록한다. 본문은 server CreateRoutineReqDto, 응답은 만든 루틴 */
export const registerAiCallTask = (request: ApiRequest, callId: number, body: CreateRoutineBody) =>
  request<Routine>(`/v1/ai-calls/${callId}/tasks`, { method: 'POST', body });
