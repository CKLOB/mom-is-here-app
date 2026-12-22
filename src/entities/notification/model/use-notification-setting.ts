import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchNotificationSetting,
  snoozeNotifications,
  updateNotificationSetting,
  type Intensity,
  type NotificationSetting,
  type UpdateNotificationBody,
} from '../api/notification';

const KEY = ['notification-setting'] as const;

const LEVEL_TO_INTENSITY: Record<1 | 2 | 3, Intensity> = { 1: 'LOW', 2: 'MEDIUM', 3: 'HIGH' };
const INTENSITY_TO_LEVEL: Record<Intensity, 1 | 2 | 3> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

const DAILY_LIMIT: Record<Intensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 4 };
export const dailyLimit = (i: Intensity) => DAILY_LIMIT[i];

export const levelToIntensity = (level: 1 | 2 | 3) => LEVEL_TO_INTENSITY[level];
export const intensityToLevel = (i: Intensity) => INTENSITY_TO_LEVEL[i];
export const snoozedUntil = (setting: NotificationSetting | undefined, now = Date.now()) => {
  const until = setting?.snoozeUntil ? new Date(setting.snoozeUntil) : undefined;
  return until && until.getTime() > now ? until : undefined;
};
export const toHM = (t?: string | null) => (t ? t.slice(0, 5) : undefined);

export const useNotificationSetting = () =>
  useQuery({ queryKey: KEY, queryFn: fetchNotificationSetting });

export function useUpdateNotificationSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateNotificationSetting,
    onMutate: async (body: UpdateNotificationBody) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<NotificationSetting>(KEY);
      qc.setQueryData<NotificationSetting>(KEY, (cur) => (cur ? { ...cur, ...body } : cur));
      return { prev };
    },
    onError: (_e, _b, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSnoozeNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: snoozeNotifications,
    onSuccess: (setting) => qc.setQueryData(KEY, setting),
  });
}

export const minutesUntilMidnight = (now = new Date()) => {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000));
};
