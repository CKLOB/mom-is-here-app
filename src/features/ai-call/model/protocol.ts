export const MAX_AUDIO_FRAME_BYTES = 16000;
export const SAMPLE_RATE = 16000;

export type CallControlType = 'mute' | 'unmute' | 'interrupt' | 'end';

export type TaskCandidate = { title: string; dueHint?: string | null };

export type Problem = {
  status: number;
  code: string;
  title?: string;
  detail?: string;
  retryable?: boolean;
};

export type ServerMessage =
  | { type: 'listening' }
  | { type: 'interrupt' }
  | { type: 'latency'; sttFinalToFirstAudioMs: number }
  | { type: 'summary'; summary: string; taskCandidates: TaskCandidate[] }
  | { type: 'error'; problem: Problem };

export function parseServerMessage(text: string): ServerMessage | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as Record<string, unknown>;
  switch (m.type) {
    case 'listening':
    case 'interrupt':
      return { type: m.type };
    case 'latency':
      return typeof m.sttFinalToFirstAudioMs === 'number'
        ? { type: 'latency', sttFinalToFirstAudioMs: m.sttFinalToFirstAudioMs }
        : null;
    case 'summary':
      return {
        type: 'summary',
        summary: typeof m.summary === 'string' ? m.summary : '',
        taskCandidates: Array.isArray(m.taskCandidates)
          ? (m.taskCandidates as TaskCandidate[])
          : [],
      };
    case 'error': {
      const p = m.problem as Problem | undefined;
      return p && typeof p.status === 'number' ? { type: 'error', problem: p } : null;
    }
    default:
      return null;
  }
}

export function closeCodeToStatus(code: number): number | null {
  return code >= 4000 && code < 5000 ? code - 4000 : null;
}

export function isRetryableClose(code: number): boolean {
  return code === 4503 || code === 4504;
}

export type CallFailure = 'ticket' | 'context' | 'provider' | 'internal' | 'network';

export function failureFromClose(code: number): CallFailure {
  if (code === 4401) return 'ticket';
  if (code === 4422) return 'context';
  if (isRetryableClose(code)) return 'provider';
  return code >= 4000 ? 'internal' : 'network';
}

export const FAILURE_MESSAGE: Record<CallFailure, string> = {
  ticket: '통화 연결 시간이 지났어요. 다시 전화해 주세요.',
  context: '통화를 준비하지 못했어요. 다시 시도해 주세요.',
  provider: '지금 AI 연결이 불안정해요. 잠시 후 다시 시도해 주세요.',
  internal: '통화 중 문제가 생겼어요.',
  network: '네트워크 연결이 끊겼어요.',
};

export const MAX_DURATION_NOTICE =
  '최대 통화 시간에 가까워졌어요. 곧 통화를 마무리하고 요약해 드릴게요.';
