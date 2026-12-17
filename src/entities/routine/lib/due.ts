const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** 오늘 기준 며칠 뒤인지 (오늘 0, 내일 1, 지났으면 음수). 날짜 없으면 null */
export function daysUntil(iso: string | undefined, now = new Date()): number | null {
  if (!iso) return null;
  return Math.round((startOfDay(new Date(iso)) - startOfDay(now)) / DAY);
}

export function isToday(iso: string | undefined, now = new Date()) {
  return daysUntil(iso, now) === 0;
}

/** '오늘' · '내일' · '12월 9일' */
export function dueLabel(iso: string | undefined, now = new Date()): string {
  const n = daysUntil(iso, now);
  if (n === null) return '미정';
  if (n <= 0) return '오늘';
  if (n === 1) return '내일';
  const d = new Date(iso as string);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 마지막으로 한 때에서 주기만큼 뒤 (서버가 다음 차례를 정하는 식과 같다) */
export const nextDueAt = (lastIso: string, cycleDays: number) =>
  new Date(new Date(lastIso).getTime() + cycleDays * DAY).toISOString();

export const cycleLabel = (days?: number) =>
  days == null ? '주기 알아가는 중' : days === 1 ? '매일' : `${days}일마다`;

/** 서버는 루틴을 만들 때 마지막 완료일을 만든 시각으로 채운다. 이 시각 차 안의 완료는 사용자가 한 게 아니다 */
const CREATION_BASELINE_MS = 15_000;

/** 오늘 사용자가 직접 완료 처리했는지 (생성 직후 서버가 채운 기준 시각은 제외) */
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
