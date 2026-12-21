import * as Calendar from 'expo-calendar/legacy';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  createCalendarEvent,
  deleteCalendarEvent,
  fetchMonth,
  useRefreshCalendar,
  type CalendarEvent,
} from '@/entities/calendar';
import { useStore } from '@/entities/demo';

/** 오늘부터 이 기간의 기기 일정을 서버에 전달한다 */
const WINDOW_DAYS = 30;
/** 한 번에 보내는 변경 수 상한. 넘치면 다음 동기화 때 이어서 맞춘다 */
const MAX_OPS = 80;
/** 앱을 오갈 때마다 돌지 않게 하는 최소 간격 */
const MIN_GAP_MS = 60_000;

const TITLE_MAX = 100;

type DeviceEvent = { externalId: string; title: string; startAt: string; endAt: string };

/** 같은 기기 일정은 늘 같은 값이어야 서버가 중복 없이 갱신한다. 반복 일정은 회차마다 시작 시각이 달라 구분된다 */
const toExternalId = (id: string, start: Date) => `${id}@${start.getTime()}`;

async function readDeviceEvents(from: Date, to: Date): Promise<DeviceEvent[]> {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  if (calendars.length === 0) return [];
  const events = await Calendar.getEventsAsync(
    calendars.map((c) => c.id),
    from,
    to,
  );
  const seen = new Map<string, DeviceEvent>();
  for (const e of events) {
    const start = new Date(e.startDate);
    const end = new Date(e.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    const externalId = toExternalId(e.id, start);
    seen.set(externalId, {
      externalId,
      title: (e.title?.trim() || '제목 없음').slice(0, TITLE_MAX),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
    });
  }
  return [...seen.values()];
}

/** 이 기간에 걸친 달의 서버 일정 */
async function readServerEvents(from: Date, to: Date): Promise<CalendarEvent[]> {
  const months = new Map<string, [number, number]>();
  for (let t = new Date(from.getFullYear(), from.getMonth(), 1); t <= to;) {
    months.set(`${t.getFullYear()}-${t.getMonth()}`, [t.getFullYear(), t.getMonth() + 1]);
    t = new Date(t.getFullYear(), t.getMonth() + 1, 1);
  }
  const all = await Promise.all([...months.values()].map(([y, m]) => fetchMonth(y, m)));
  return all.flatMap((m) => m.days.flatMap((d) => d.events));
}

/** 기기 일정과 서버 일정을 맞춘다. 바뀐 것이 있으면 true */
async function syncOnce(alive: () => boolean): Promise<boolean> {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [device, server] = await Promise.all([
    readDeviceEvents(from, to),
    readServerEvents(from, to),
  ]);
  const onDevice = new Map(device.map((e) => [e.externalId, e]));
  // 서버에 있는 기기 일정만 대상으로 한다. 앱에서 직접 넣은 일정(externalId 없음)은 건드리지 않는다
  const synced = server.filter((e) => !!e.externalId);
  const onServer = new Map(synced.map((e) => [e.externalId as string, e]));

  const upserts = device.filter((e) => {
    const s = onServer.get(e.externalId);
    return (
      !s ||
      s.title !== e.title ||
      new Date(s.startAt).getTime() !== new Date(e.startAt).getTime() ||
      new Date(s.endAt).getTime() !== new Date(e.endAt).getTime()
    );
  });
  // 기기에서 지워졌거나 시각이 바뀌어 더는 없는 일정
  const removals = synced.filter((e) => {
    const start = new Date(e.startAt).getTime();
    return (
      start >= from.getTime() && start <= to.getTime() && !onDevice.has(e.externalId as string)
    );
  });

  let ops = 0;
  let changed = false;
  for (const e of removals) {
    if (ops++ >= MAX_OPS || !alive()) break;
    await deleteCalendarEvent(e.id)
      .then(() => (changed = true))
      .catch(() => undefined);
  }
  for (const e of upserts) {
    if (ops++ >= MAX_OPS || !alive()) break;
    await createCalendarEvent(e)
      .then(() => (changed = true))
      .catch(() => undefined);
  }
  return changed;
}

/**
 * 연동이 켜져 있으면 기기 캘린더의 일정 제목·시간을 서버에 맞춘다.
 * 연동을 켤 때, 앱을 열 때, 앱으로 돌아올 때 돈다.
 * 휴대폰 캘린더 권한이 없으면 연동을 끄고 직접 넣는 길로 돌려보낸다.
 */
export function useCalendarSync() {
  const linked = useStore((s) => s.calendarLinked);
  const refresh = useRefreshCalendar();
  const running = useRef(false);
  const lastRun = useRef(0);

  useEffect(() => {
    if (!linked) return;
    let alive = true;

    const run = async (force: boolean) => {
      if (running.current || (!force && Date.now() - lastRun.current < MIN_GAP_MS)) return;
      running.current = true;
      try {
        let perm = await Calendar.getCalendarPermissionsAsync();
        if (!perm.granted && perm.canAskAgain)
          perm = await Calendar.requestCalendarPermissionsAsync();
        if (!alive) return;
        if (!perm.granted) {
          const st = useStore.getState();
          st.setPerm('calendar', 'denied');
          st.set({ calendarLinked: false });
          st.showToast('캘린더 권한이 꺼져 있어 연동하지 못했어요');
          return;
        }
        useStore.getState().setPerm('calendar', 'granted');
        if (await syncOnce(() => alive)) refresh();
        lastRun.current = Date.now();
      } catch {
        // 네트워크나 일시 오류는 조용히 넘기고 다음에 다시 맞춘다
      } finally {
        running.current = false;
      }
    };

    run(true);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run(false);
    });
    return () => {
      alive = false;
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked]);
}
