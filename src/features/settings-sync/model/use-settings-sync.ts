import { useEffect, useRef } from 'react';

import { useAiStyle, useUpdateAiStyle, type AiStyleCode } from '@/entities/ai-style';
import { useCalendarSetting, useUpdateCalendarSetting } from '@/entities/calendar-setting';
import {
  useCheckInSetting,
  useUpdateCheckInSetting,
  type CheckInCallSetting,
  type CheckInFrequency,
} from '@/entities/check-in-call';
import { useConsents, useUpdateConsent, type ConsentType } from '@/entities/consent';
import {
  toRegion,
  useStore,
  type CheckInCycle,
  type CheckInSetting,
  type CheckInSlot,
  type StyleId,
} from '@/entities/demo';

const STYLE_TO_CODE: Record<StyleId, AiStyleCode> = {
  gentle: 'GENTLE',
  careful: 'METICULOUS',
  cheerful: 'CHEERFUL',
  practical: 'PRACTICAL',
};
export const toAiStyleCode = (id: StyleId) => STYLE_TO_CODE[id];

const CODE_TO_STYLE = Object.fromEntries(
  Object.entries(STYLE_TO_CODE).map(([k, v]) => [v, k]),
) as Record<AiStyleCode, StyleId>;

const CYCLE_TO_FREQ: Record<CheckInCycle, CheckInFrequency> = {
  daily: 'DAILY',
  every2: 'EVERY_OTHER_DAY',
  weekly: 'WEEKLY',
};
const FREQ_TO_CYCLE = Object.fromEntries(
  Object.entries(CYCLE_TO_FREQ).map(([k, v]) => [v, k]),
) as Record<CheckInFrequency, CheckInCycle>;
/** 전화가 올 시간대. 서버가 이 안에서 하루 한 번 무작위 시각을 정한다 */
const SLOT_WINDOW: Record<CheckInSlot, [string, string]> = {
  morning: ['08:00:00', '12:00:00'],
  afternoon: ['12:00:00', '18:00:00'],
  evening: ['18:00:00', '22:00:00'],
};
const slotOf = (start: string): CheckInSlot => {
  const h = Number(start.slice(0, 2));
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
};
const toLocalCheckIn = (s: CheckInCallSetting): CheckInSetting => ({
  enabled: s.enabled,
  cycle: FREQ_TO_CYCLE[s.frequency],
  slot: slotOf(s.preferredWindowStart),
});

/** 앱의 동의 키 ↔ 서버 동의 종류. share(노하우 공개)는 서버에 대응이 없어 기기에만 둔다 */
const CONSENT_MAP = {
  family: 'FAMILY_CONNECT',
  calendar: 'CALENDAR_INTEGRATION',
  voice: 'VOICE',
  voiceClone: 'VOICE_CLONE',
  clone: 'CLONE',
} as const satisfies Record<string, ConsentType>;

/**
 * 서버 값과 기기 값을 맞춘다.
 * - 처음에는 서버 값이 이긴다.
 * - 이후 서버 값이 바뀌면 기기 값을 서버에 맞추고, 기기 값이 바뀌면 서버로 보낸다.
 * 어느 화면에서 바꿔도 이 한 곳에서 서버로 간다.
 */
function useTwoWay<T>(
  server: T | undefined,
  local: T,
  setLocal: (v: T) => void,
  push: (v: T) => void,
) {
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (server === undefined) return;
    const s = JSON.stringify(server);
    const l = JSON.stringify(local);
    if (last.current === undefined || s !== last.current) {
      last.current = s;
      if (l !== s) setLocal(server);
      return;
    }
    if (l !== last.current) {
      last.current = l;
      push(local);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, local]);
}

export function useSettingsSync() {
  const set = useStore((s) => s.set);
  const setStyle = useStore((s) => s.setStyle);
  const showToast = useStore((s) => s.showToast);
  const style = useStore((s) => s.style);
  const calendarLinked = useStore((s) => s.calendarLinked);
  const checkIn = useStore((s) => s.checkIn);
  const region = useStore((s) => s.region);
  const consents = useStore((s) => s.consents);

  const aiStyle = useAiStyle().data;
  const calendar = useCalendarSetting().data;
  const checkInServer = useCheckInSetting().data;
  const putCheckIn = useUpdateCheckInSetting();
  const consentList = useConsents().data;
  const agreed = (type: ConsentType) => consentList?.find((c) => c.consentType === type)?.agreed;
  const failed = () => showToast('저장하지 못했어요. 다시 시도해 주세요');
  const putStyle = useUpdateAiStyle();
  const putConsent = useUpdateConsent();
  // 서버는 캘린더 동의가 없으면 연동을 켜지 못하게 한다. 연결을 누른 순간을 동의로 보고, 화면은 바로 바꾼 채 서버에는 동의부터 기록한다
  const putCalendar = useUpdateCalendarSetting((b) =>
    !b.enabled || agreed('CALENDAR_INTEGRATION') === true
      ? Promise.resolve()
      : putConsent.mutateAsync({ type: 'CALENDAR_INTEGRATION', agreed: true }),
  );

  useTwoWay(aiStyle ? CODE_TO_STYLE[aiStyle.style] : undefined, style, setStyle, (v) =>
    putStyle.mutate(STYLE_TO_CODE[v], { onError: failed }),
  );

  useTwoWay(
    calendar
      ? { enabled: calendar.enabled, region: toRegion(calendar.regionCode ?? region) }
      : undefined,
    { enabled: calendarLinked, region },
    (v) => set({ calendarLinked: v.enabled, region: v.region }),
    (v) => putCalendar.mutate({ enabled: v.enabled, regionCode: v.region }, { onError: failed }),
  );

  // 방해 금지·미루기는 서버 값을 그대로 두고 주기·시간대·켜짐만 바꾼다
  useTwoWay(
    checkInServer ? toLocalCheckIn(checkInServer) : undefined,
    checkIn,
    (v) => set({ checkIn: v }),
    (v) =>
      checkInServer &&
      putCheckIn.mutate(
        {
          ...checkInServer,
          enabled: v.enabled,
          frequency: CYCLE_TO_FREQ[v.cycle],
          preferredWindowStart: SLOT_WINDOW[v.slot][0],
          preferredWindowEnd: SLOT_WINDOW[v.slot][1],
        },
        { onError: failed },
      ),
  );

  for (const key of Object.keys(CONSENT_MAP) as (keyof typeof CONSENT_MAP)[]) {
    const type = CONSENT_MAP[key];
    // eslint-disable-next-line react-hooks/rules-of-hooks -- CONSENT_MAP은 상수라 호출 순서가 늘 같다
    useTwoWay(
      consentList ? (agreed(type) ?? consents[key]) : undefined,
      consents[key],
      (v) => set({ consents: { ...useStore.getState().consents, [key]: v } }),
      (v) => putConsent.mutate({ type, agreed: v }, { onError: failed }),
    );
  }
}
