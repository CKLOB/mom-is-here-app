import { ApiError } from '@/shared/api';
import { tr } from '@/shared/lib/i18n';

import { messages } from './messages';

export function chatErrorMessage(e: unknown): string {
  const t = tr(messages);
  if (e instanceof Error && e.name === 'AbortError') return t.timeout;
  if (e instanceof ApiError) {
    if (e.status === 408 || e.status === 504) return t.timeout;
    if (e.status === 429) return t.busy;
    if (e.status >= 500) return t.server;
    return e.message || t.sendFailed;
  }
  return t.offline;
}
