import { request } from '@/shared/api';

export type PatternStatus = 'READY' | 'NOT_ENOUGH_RECORDS' | 'NO_CLEAR_PATTERN';

export type TimeOfDay = 'DAWN' | 'MORNING' | 'AFTERNOON' | 'EVENING';

export type WeeklySummary = {
  status: PatternStatus;
  count: number;
  lastWeekCount: number;
  routines: { name: string; count: number }[];
  message: string | null;
};

export type RoutineHabit = {
  status: PatternStatus;
  recordCount: number;
  requiredCount: number;
  weekday: string | null;
  timeOfDay: TimeOfDay | null;
  matchCount: number;
  message: string | null;
};

export type RoutinePostponement = {
  status: PatternStatus;
  postponeCount: number;
  completionCount: number;
  requiredCount: number;
  message: string | null;
};

export type RoutinePattern = {
  routineId: number;
  name: string;
  habit: RoutineHabit | null;
  postponement: RoutinePostponement | null;
};

export type PatternSuggestion = {
  type: 'BUSY_DAY' | 'CYCLE' | 'POSTPONE';
  routineId: number;
  routineName: string;
  message: string;
  reason: string | null;
  recordCount: number | null;
  currentCycleDays: number | null;
  suggestedCycleDays: number | null;
};

export type LifePatterns = {
  enabled: boolean;
  calendarIntegrated: boolean;
  weekly: WeeklySummary | null;
  routines: RoutinePattern[];
  busyDay: { date: string; eventCount: number; busy: boolean } | null;
  suggestion: PatternSuggestion | null;
};

export const fetchLifePatterns = () => request<LifePatterns>('/v1/life-patterns');

export const acceptBusyDay = (routineId: number) =>
  request<LifePatterns>('/v1/life-patterns/busy-day/accept', {
    method: 'POST',
    body: { routineId },
  });

export const rejectBusyDay = () =>
  request<LifePatterns>('/v1/life-patterns/busy-day/reject', { method: 'POST' });

export const setLifePatternsEnabled = (enabled: boolean) =>
  request<LifePatterns>('/v1/life-patterns/setting', { method: 'PUT', body: { enabled } });
