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

/** 강도별 하루 최대 잔소리 횟수. 서버가 강도로 정하고 따로 바꿀 수 없다 (서버 dailyLimitFor) */
const DAILY_LIMIT: Record<Intensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 4 };
export const dailyLimit = (i: Intensity) => DAILY_LIMIT[i];

export const levelToIntensity = (level: 1 | 2 | 3) => LEVEL_TO_INTENSITY[level];
export const intensityToLevel = (i: Intensity) => INTENSITY_TO_LEVEL[i];
/** 미루기가 아직 안 끝났으면 끝나는 시각, 아니면 undefined */
export const snoozedUntil = (setting: NotificationSetting | undefined, now = Date.now()) => {
  const until = setting?.snoozeUntil ? new Date(setting.snoozeUntil) : undefined;
  return until && until.getTime() > now ? until : undefined;
};
/** 서버의 'HH:mm:ss'를 화면용 'HH:mm'으로 */
export const toHM = (t?: string | null) => (t ? t.slice(0, 5) : undefined);

export const useNotificationSetting = () =>
  useQuery({ queryKey: KEY, queryFn: fetchNotificationSetting });

/** 바꾼 값을 먼저 화면에 반영하고, 실패하면 되돌린다. 서버는 PUT이라 현재 값에 덮어써서 보낸다 */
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

/** 잔소리 미루기. 응답에 바뀐 설정(snoozeUntil)이 오니 그대로 넣는다 */
export function useSnoozeNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: snoozeNotifications,
    onSuccess: (setting) => qc.setQueryData(KEY, setting),
  });
}

/** 오늘 자정까지 남은 분 ('오늘 그만') */
export const minutesUntilMidnight = (now = new Date()) => {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000));
};
