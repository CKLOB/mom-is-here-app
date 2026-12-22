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
  const n = daysUntil(iso, now);
  if (n === null) return '미정';
  if (n <= 0) return '오늘';
  if (n === 1) return '내일';
  const d = new Date(iso as string);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export const nextDueAt = (lastIso: string, cycleDays: number) =>
  new Date(new Date(lastIso).getTime() + cycleDays * DAY).toISOString();

export const cycleLabel = (days?: number) =>
  days == null ? '주기 알아가는 중' : days === 1 ? '매일' : `${days}일마다`;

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
