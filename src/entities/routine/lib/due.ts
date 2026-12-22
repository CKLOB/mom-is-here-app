import { tr } from '@/shared/lib/i18n';

import { messages } from './messages';

const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function daysUntil(iso: string | undefined, now = new Date()): number | null {
  if (!iso) return null;
  return Math.round((startOfDay(new Date(iso)) - startOfDay(now)) / DAY);
}

export function isToday(iso: string | undefined, now = new Date()) {
  return daysUntil(iso, now) === 0;
}

export function dueLabel(iso: string | undefined, now = new Date()): string {
  const t = tr(messages);
  const n = daysUntil(iso, now);
  if (n === null) return t.unset;
  if (n <= 0) return t.today;
  if (n === 1) return t.tomorrow;
  const d = new Date(iso as string);
  return t.date(d.getMonth() + 1, d.getDate());
}

export const nextDueAt = (lastIso: string, cycleDays: number) =>
  new Date(new Date(lastIso).getTime() + cycleDays * DAY).toISOString();

export const cycleLabel = (days?: number) => {
  const t = tr(messages);
  return days == null ? t.learning : days === 1 ? t.daily : t.every(days);
};

const CREATION_BASELINE_MS = 15_000;

export function isCompletedToday(
  routine: { lastCompletedAt?: string; createdAt: string },
  now = new Date(),
): boolean {
  if (!routine.lastCompletedAt || !isToday(routine.lastCompletedAt, now)) return false;
  return (
    new Date(routine.lastCompletedAt).getTime() - new Date(routine.createdAt).getTime() >
    CREATION_BASELINE_MS
  );
}
