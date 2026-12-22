import type { RoutineCategory } from '../api/routine';

export const ROUTINE_CATEGORIES: readonly (readonly [RoutineCategory, string])[] = [
  ['LAUNDRY', '빨래'],
  ['CLEANING', '청소'],
  ['RECYCLING', '분리수거'],
  ['OTHER', '기타'],
];

export const CYCLE_DAYS = [1, 3, 7, 14, 30] as const;

export const DEFAULT_CYCLE_DAYS = 7;
