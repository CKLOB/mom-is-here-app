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
  useStore,
  type CheckInCycle,
  type CheckInSetting,
  type CheckInSlot,
  type StyleId,
} from '@/entities/demo';
import { tr } from '@/shared/lib/i18n';

import { messages } from './messages';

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

const CONSENT_MAP = {
  family: 'FAMILY_CONNECT',
  calendar: 'CALENDAR_INTEGRATION',
  voice: 'VOICE',
  voiceClone: 'VOICE_CLONE',
  clone: 'CLONE',
} as const satisfies Record<string, ConsentType>;

function useTwoWay<T>(
  server: T | undefined,
  local: T,
  setLocal: (v: T) => void,
  push: (v: T) => void,
) {
  const seen = useRef<string | undefined>(undefined);
  const sent = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (server === undefined) return;
    const s = JSON.stringify(server);
    const l = JSON.stringify(local);
    if (s !== seen.current) {
      seen.current = s;
      sent.current = undefined;
      if (l !== s) setLocal(server);
      return;
    }
    if (l !== s && l !== sent.current) {
      sent.current = l;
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
  const failed = () => showToast(tr(messages).saveFailed);
  const putStyle = useUpdateAiStyle();
  const putConsent = useUpdateConsent();
  const putCalendar = useUpdateCalendarSetting((b) =>
    !b.enabled || agreed('CALENDAR_INTEGRATION') === true
      ? Promise.resolve()
      : putConsent.mutateAsync({ type: 'CALENDAR_INTEGRATION', agreed: true }),
  );

  useTwoWay(aiStyle ? CODE_TO_STYLE[aiStyle.style] : undefined, style, setStyle, (v) =>
    putStyle.mutate(STYLE_TO_CODE[v], { onError: failed }),
  );

  // 새 사용자는 서버에 지역이 없다. useTwoWay는 처음 받은 서버 값을 따르므로 로컬 지역과 같다고 보고 보내지 않는다.
  // 그래서 비어 있으면 온보딩에서 고른 지역을 한 번 채운다.
  const regionFilled = useRef(false);
  useEffect(() => {
    if (!calendar || calendar.regionCode || !consentList || regionFilled.current) return;
    regionFilled.current = true;
    const withdrawn = calendar.enabled && agreed('CALENDAR_INTEGRATION') === false;
    putCalendar.mutate(
      { enabled: calendar.enabled && !withdrawn, regionCode: region },
      { onError: () => (regionFilled.current = false) },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendar, consentList]);

  useTwoWay(
    calendar ? { enabled: calendar.enabled, region: calendar.regionCode ?? region } : undefined,
    { enabled: calendarLinked, region },
    (v) => set({ calendarLinked: v.enabled, region: v.region }),
    (v) => {
      const withdrawn = !!calendar?.enabled && agreed('CALENDAR_INTEGRATION') === false;
      putCalendar.mutate(
        { enabled: v.enabled && !withdrawn, regionCode: v.region },
        { onError: failed },
      );
    },
  );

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
