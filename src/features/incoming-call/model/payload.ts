/** 서버가 안부 전화를 걸 때 보내는 푸시 값 (docs/spec/check-in-call.md) */
export type IncomingCall = { checkInCallId: number; callerName: string };

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** 푸시 페이로드가 안부 전화면 꺼낸다. 기기·상황마다 data가 한 겹 더 싸여 올 수 있어 여러 자리를 본다 */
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
      return { checkInCallId: id, callerName: String(o.callerName || '엄마') };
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
