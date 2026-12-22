import { useT } from '@/shared/lib/i18n';

import type { RoutineCategory } from '../api/routine';
import { messages } from './messages';

export const ROUTINE_CATEGORY_KEYS: readonly RoutineCategory[] = [
  'LAUNDRY',
  'CLEANING',
  'RECYCLING',
  'OTHER',
];

export function useRoutineCategories(): readonly (readonly [RoutineCategory, string])[] {
  const labels = useT(messages).categories;
  return ROUTINE_CATEGORY_KEYS.map((k) => [k, labels[k]] as const);
}

export const CYCLE_DAYS = [1, 3, 7, 14, 30] as const;

export const DEFAULT_CYCLE_DAYS = 7;
