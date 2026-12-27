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
import { tr } from '@/shared/lib/i18n';

import { assignExternalIds } from '../lib/external-id';
import { messages } from './messages';

const WINDOW_DAYS = 30;
const MAX_OPS = 80;
const MIN_GAP_MS = 60_000;

const TITLE_MAX = 100;

type DeviceEvent = {
  id: string;
  recurring: boolean;
  title: string;
  startAt: string;
  endAt: string;
};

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
    seen.set(`${e.id}@${start.getTime()}`, {
      id: e.id,
      recurring: !!e.recurrenceRule || !!e.originalId || !!e.isDetached,
      title: (e.title?.trim() || tr(messages).untitled).slice(0, TITLE_MAX),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
    });
  }
  return [...seen.values()];
}

async function readServerEvents(from: Date, to: Date): Promise<CalendarEvent[]> {
  const months = new Map<string, [number, number]>();
  for (let t = new Date(from.getFullYear(), from.getMonth(), 1); t <= to;) {
    months.set(`${t.getFullYear()}-${t.getMonth()}`, [t.getFullYear(), t.getMonth() + 1]);
    t = new Date(t.getFullYear(), t.getMonth() + 1, 1);
  }
  const all = await Promise.all([...months.values()].map(([y, m]) => fetchMonth(y, m)));
  return all.flatMap((m) => m.days.flatMap((d) => d.events));
}

async function syncOnce(alive: () => boolean): Promise<boolean> {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [read, server] = await Promise.all([
    readDeviceEvents(from, to),
    readServerEvents(from, to),
  ]);
  const synced = server.filter((e) => !!e.externalId);
  const device = assignExternalIds(
    read,
    synced.map((e) => e.externalId as string),
    from,
  );
  const onDevice = new Map(device.map((e) => [e.externalId, e]));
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
    const { externalId, title, startAt, endAt } = e;
    await createCalendarEvent({ externalId, title, startAt, endAt })
      .then(() => (changed = true))
      .catch(() => undefined);
  }
  return changed;
}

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
          st.showToast(tr(messages).permOff);
          return;
        }
        useStore.getState().setPerm('calendar', 'granted');
        if (await syncOnce(() => alive)) refresh();
        lastRun.current = Date.now();
      } catch {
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
