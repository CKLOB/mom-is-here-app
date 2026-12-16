import type { RoutineCategory } from '../api/routine';

/** 루틴을 만들 때 고르는 분야. 순서가 화면 표시 순서다 */
export const ROUTINE_CATEGORIES: readonly (readonly [RoutineCategory, string])[] = [
  ['LAUNDRY', '빨래'],
  ['CLEANING', '청소'],
  ['RECYCLING', '분리수거'],
  ['OTHER', '기타'],
];

/** 루틴을 만들 때 고르는 처음 주기(일). 라벨은 cycleLabel */
export const CYCLE_DAYS = [1, 3, 7, 14, 30] as const;

export const DEFAULT_CYCLE_DAYS = 7;
