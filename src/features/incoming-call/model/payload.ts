import { tr } from '@/shared/lib/i18n';

import { messages } from './messages';

export type IncomingCall = { checkInCallId: number; callerName: string };

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export function parseIncomingCall(raw: unknown): IncomingCall | null {
  const seen = new Set<unknown>();
  const walk = (v: unknown): IncomingCall | null => {
    if (!v || seen.has(v)) return null;
    if (typeof v === 'string') {
      try {
        return walk(JSON.parse(v));
      } catch {
        return null;
      }
    }
    if (typeof v !== 'object') return null;
    seen.add(v);
    const o = v as Record<string, unknown>;
    const id = num(o.checkInCallId);
    if (o.type === 'CHECK_IN_CALL' && id) {
      return { checkInCallId: id, callerName: String(o.callerName || tr(messages).mom) };
    }
    for (const k of [
      'data',
      'dataString',
      'body',
      'notification',
      'request',
      'content',
      'trigger',
    ]) {
      const hit = walk(o[k]);
      if (hit) return hit;
    }
    return null;
  };
  return walk(raw);
}
