import { tr } from '@/shared/lib/i18n';

import type { Weekday } from '../api/routine';
import { messages } from './messages';
import { WEEKDAYS } from './options';

const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function daysUntil(iso: string | undefined, now = new Date()): number | null {
  if (!iso) return null;
  return Math.round((startOfDay(new Date(iso)) - startOfDay(now)) / DAY);
}

export function isToday(iso: string | undefined, now = new Date()) {
  return daysUntil(iso, now) === 0;
}

export function isOverdue(iso: string | undefined, now = new Date()) {
  return (daysUntil(iso, now) ?? 0) < 0;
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

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export const dueDay = (routine: { nextDueAt?: string }, now = Date.now()) => {
  const due = routine.nextDueAt ? Date.parse(routine.nextDueAt) : now;
  return new Date(Math.max(due, now) + KST_OFFSET_MS).toISOString().slice(0, 10);
};

export const nextDueAt = (lastIso: string, cycleDays: number) =>
  new Date(new Date(lastIso).getTime() + cycleDays * DAY).toISOString();

export const postponedDueAt = (routine: { nextDueAt?: string }, days: number, now = Date.now()) => {
  const due = routine.nextDueAt ? new Date(routine.nextDueAt).getTime() : now;
  return new Date(Math.max(due, now) + days * DAY).toISOString();
};

export const weekdayLabel = (day: Weekday) => tr(messages).weekdays[day];

export const weekdaysLabel = (weekdays: readonly Weekday[]) => {
  const t = tr(messages);
  if (weekdays.length === WEEKDAYS.length) return t.daily;
  return t.weekly(
    WEEKDAYS.filter((d) => weekdays.includes(d))
      .map(weekdayLabel)
      .join(t.weekdaySep),
  );
};

export const cycleLabel = (
  days?: number | null,
  weekdays?: readonly Weekday[],
  oneTime?: boolean,
) => {
  const t = tr(messages);
  if (oneTime) return t.once;
  if (weekdays?.length) return weekdaysLabel(weekdays);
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
