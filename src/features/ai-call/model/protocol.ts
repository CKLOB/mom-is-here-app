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

export type DeviceMessage = { actionId: number; device: unknown };

export type WebSource = { title: string; url: string };

const MAX_SOURCES = 3;

const isWebSource = (s: unknown): s is WebSource => {
  const { title, url } = (s ?? {}) as Partial<WebSource>;
  return typeof title === 'string' && typeof url === 'string' && /^https?:\/\//i.test(url);
};

export type ServerMessage =
  | { type: 'listening' }
  | { type: 'interrupt' }
  | { type: 'latency'; sttFinalToFirstAudioMs: number }
  | { type: 'summary'; summary: string; taskCandidates: TaskCandidate[] }
  | ({ type: 'device' } & DeviceMessage)
  | { type: 'sources'; sources: WebSource[] }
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
    case 'device':
      return typeof m.actionId === 'number' && m.device
        ? { type: 'device', actionId: m.actionId, device: m.device }
        : null;
    case 'sources':
      return {
        type: 'sources',
        sources: Array.isArray(m.sources)
          ? m.sources.filter(isWebSource).slice(0, MAX_SOURCES)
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
