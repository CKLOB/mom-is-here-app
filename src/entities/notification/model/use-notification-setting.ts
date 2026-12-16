import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchNotificationSetting,
  updateNotificationSetting,
  type Intensity,
  type NotificationSetting,
  type UpdateNotificationBody,
} from '../api/notification';

const KEY = ['notification-setting'] as const;

const LEVEL_TO_INTENSITY: Record<1 | 2 | 3, Intensity> = { 1: 'LOW', 2: 'MEDIUM', 3: 'HIGH' };
const INTENSITY_TO_LEVEL: Record<Intensity, 1 | 2 | 3> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

export const levelToIntensity = (level: 1 | 2 | 3) => LEVEL_TO_INTENSITY[level];
export const intensityToLevel = (i: Intensity) => INTENSITY_TO_LEVEL[i];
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
