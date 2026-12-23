import { tr } from '@/shared/lib/i18n';

import type { NotificationItem } from '../api/notification';
import { messages } from './messages';

export type NotificationGroup = 'today' | 'yesterday' | 'week' | 'earlier';

export const NOTIFICATION_GROUPS: NotificationGroup[] = ['today', 'yesterday', 'week', 'earlier'];

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function groupOf(createdAt: string, now = new Date()): NotificationGroup {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(createdAt))) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return 'week';
  return 'earlier';
}

export function timeLabel(createdAt: string): string {
  const d = new Date(createdAt);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return tr(messages).time(h, m);
}

export function resolveDeepLink(
  link: NotificationItem['deepLink'],
  receivedQuestionIds: ReadonlySet<string> = new Set(),
): string {
  if (!link) return '/';
  if (link === '/routines') return '/?tab=routine';
  if (link === '/family') return '/family';
  if (link === '/knowhow/mine') return '/knowhow?tab=tips&mine=1';
  if (link.startsWith('/family/questions/')) {
    const id = link.slice('/family/questions/'.length);
    return receivedQuestionIds.has(id) ? `/parent/reply/${id}` : '/family';
  }
  return '/';
}
