import type { NotificationItem } from '../api/notification';

export type NotificationGroup = '오늘' | '어제' | '이번 주' | '이전';

export const NOTIFICATION_GROUPS: NotificationGroup[] = ['오늘', '어제', '이번 주', '이전'];

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function groupOf(createdAt: string, now = new Date()): NotificationGroup {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(createdAt))) / DAY);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  if (days < 7) return '이번 주';
  return '이전';
}

export function timeLabel(createdAt: string): string {
  const d = new Date(createdAt);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`;
}

export function resolveDeepLink(
  link: NotificationItem['deepLink'],
  receivedQuestionIds: ReadonlySet<string> = new Set(),
): string {
  if (!link) return '/';
  if (link === '/routines') return '/?tab=routine';
  if (link.startsWith('/family/questions/')) {
    const id = link.slice('/family/questions/'.length);
    return receivedQuestionIds.has(id) ? `/parent/reply/${id}` : '/family';
  }
  return '/';
}
