import { tr } from '@/shared/lib/i18n';

import { messages } from '../model/messages';

export function ago(iso: string) {
  const t = tr(messages);
  const d = new Date(iso);
  const min = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return t.justNow;
  if (min < 60) return t.minAgo(min);
  if (min < 60 * 24) return t.hourAgo(Math.floor(min / 60));
  if (min < 60 * 48) return t.yesterday;
  return t.date(d.getMonth() + 1, d.getDate());
}
