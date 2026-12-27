import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useCreateEvent, useUpdateEvent } from '@/entities/calendar';
import { useAppStore } from '@/entities/demo';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  RepeatTimeField,
  WEEKDAYS,
  cycleLabel,
  useRoutineActions,
  weekdayLabel,
  weekdaysLabel,
  type RoutineCategory,
  type Weekday,
} from '@/entities/routine';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Cta,
  Field,
  Note,
  Pill,
  Screen,
  Text,
  TimeSheet,
  Toggle,
} from '@/shared/ui';

import { dateKey, parseDate } from './date';
import { DateSheet } from './date-sheet';
import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

type Picker = 'startDate' | 'startTime' | 'endDate' | 'endTime';

const REPEATS = ['none', 'cycle', 'weekdays'] as const;
type Repeat = (typeof REPEATS)[number];
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const PLACE_MAX = 100;
const EVENT_TITLE_MAX = 100;
const REPEAT_TITLE_MAX = 50;

const CATEGORY_HINTS: [RegExp, RoutineCategory][] = [
  [/빨래|세탁|수건|이불|laundry|wash|洗濯/i, 'LAUNDRY'],
  [/분리수거|쓰레기|재활용|recycl|trash|garbage|ゴミ/i, 'RECYCLING'],
  [/청소|설거지|화장실|clean|掃除/i, 'CLEANING'],
];
const guessCategory = (name: string): RoutineCategory =>
  CATEGORY_HINTS.find(([re]) => re.test(name))?.[1] ?? 'OTHER';

type EventParams = {
  date?: string;
  name?: string;
  repeat?: string;
  from?: string;
  hint?: string;
  id?: string;
  title?: string;
  startAt?: string;
  endAt?: string;
  allDay?: string;
  location?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const midnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;

function initial(p: EventParams) {
  const start = p.startAt ? new Date(p.startAt) : null;
  const end = p.endAt ? new Date(p.endAt) : null;
  if (start && end && !isNaN(start.getTime()) && !isNaN(end.getTime())) {
    const allDay = p.allDay === '1' || (end > start && midnight(start) && midnight(end));
    const last = allDay ? new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1) : end;
    return {
      allDay,
      startDate: dateKey(start),
      startTime: allDay ? '19:00' : hhmm(start),
      endDate: dateKey(last < start ? start : last),
      endTime: allDay ? '20:00' : hhmm(end),
    };
  }
  const day = p.date && DAY_RE.test(p.date) ? p.date : dateKey(new Date());
  const now = new Date();
  const hour = day === dateKey(now) ? Math.min(now.getHours() + 1, 23) : 19;
  return {
    allDay: false,
    startDate: day,
    startTime: `${pad(hour)}:00`,
    endDate: day,
    endTime: hour === 23 ? '23:59' : `${pad(hour + 1)}:00`,
  };
}

export function EventNewPage() {
  const s = useAppStore();
  const t = useT(messages);
  const params = useLocalSearchParams<EventParams>();
  const editId = params.id ? Number(params.id) : null;
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const pending = create.isPending || update.isPending;
  const [form, setForm] = useState(() => initial(params));
  const [title, setTitle] = useState(params.title ?? params.name ?? '');
  const [repeat, setRepeat] = useState<Repeat>(
    editId === null && (params.repeat === 'cycle' || params.repeat === 'weekdays')
      ? params.repeat
      : 'none',
  );
  const [cycle, setCycle] = useState<number>(DEFAULT_CYCLE_DAYS);
  const [days, setDays] = useState<Weekday[]>([]);
  const { create: createRoutine } = useRoutineActions();
  const repeating = repeat !== 'none';
  const fromChat = params.from === 'chat';
  const toggleDay = (d: Weekday) =>
    setDays((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));
  const [repeatTime, setRepeatTime] = useState<string | null>(null);
  const [place, setPlace] = useState(params.location ?? '');
  const [open, setOpen] = useState<Picker | null>(null);
  const [sheetKey, setSheetKey] = useState(0);

  const startAt = parseDate(form.startDate, form.allDay ? '00:00' : form.startTime);
  const endAt = form.allDay
    ? parseDate(form.endDate, '00:00', 1)
    : parseDate(form.endDate, form.endTime);
  const valid = repeating || endAt > startAt;
  const done = () => (fromChat && router.canGoBack() ? router.back() : back());

  const show = (p: Picker) => {
    setSheetKey((n) => n + 1);
    setOpen(p);
  };
  const moveStart = (to: { startDate?: string; startTime?: string }) =>
    setForm((f) => {
      const next = { ...f, ...to };
      const length =
        parseDate(f.endDate, f.endTime).getTime() - parseDate(f.startDate, f.startTime).getTime();
      const end = new Date(
        parseDate(next.startDate, next.startTime).getTime() + (length > 0 ? length : HOUR_MS),
      );
      return { ...next, endDate: dateKey(end), endTime: hhmm(end) };
    });

  const addRepeating = () => {
    const name = title.trim().slice(0, REPEAT_TITLE_MAX);
    const category = guessCategory(name);
    const first = parseDate(form.startDate);
    const detail = { repeatTime: repeatTime ?? undefined, location: place.trim() || undefined };
    if (repeat === 'weekdays') {
      createRoutine
        .mutateAsync({ name, category, weekdays: days, ...detail })
        .catch(() => s.showToast(t.addFailed));
      s.showToast(t.addedWeekly(weekdaysLabel(days)));
    } else {
      const lastDoneAt = new Date(
        Math.min(Date.now(), first.getTime() - cycle * DAY_MS + 12 * 3_600_000),
      ).toISOString();
      createRoutine
        .mutateAsync({ name, category, initialCycleDays: cycle, lastDoneAt, ...detail })
        .catch(() => s.showToast(t.addFailed));
      s.showToast(t.addedCycle(cycleLabel(cycle)));
    }
    done();
  };

  const submit = () => {
    if (repeating) return addRepeating();
    const body = {
      title: title.trim(),
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      allDay: form.allDay,
      ...(place.trim() && { location: place.trim() }),
    };
    if (editId !== null) {
      update.mutate(
        { id: editId, ...body },
        {
          onSuccess: () => {
            s.showToast(t.saved);
            back();
          },
          onError: (e) =>
            s.showToast(e instanceof ApiError && e.status === 409 ? t.phoneEvent : t.saveFailed),
        },
      );
      return;
    }
    create.mutate(body, {
      onSuccess: () => {
        s.showToast(t.added(startAt.getMonth() + 1, startAt.getDate()));
        done();
      },
      onError: () => s.showToast(t.addFailed),
    });
  };

  const dateLabel = (v: string) => {
    const d = parseDate(v);
    return t.dateLabel(d.getMonth() + 1, d.getDate(), t.week[d.getDay()]);
  };
  const pickerButton = (p: Picker, label: string, value: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => show(p)}
      className="h-[52px] flex-1 justify-center rounded-inset bg-inset px-4 active:opacity-70">
      <Text weight="medium">{value}</Text>
    </Pressable>
  );
  const range = (which: 'start' | 'end') => (
    <>
      <Text variant="meta" tone="text3" className="mb-2 mt-5">
        {which === 'start' ? t.start : t.end}
      </Text>
      <View className="flex-row gap-2">
        {pickerButton(
          `${which}Date`,
          which === 'start' ? t.startDate : t.endDate,
          dateLabel(which === 'start' ? form.startDate : form.endDate),
        )}
        {!form.allDay &&
          pickerButton(
            `${which}Time`,
            which === 'start' ? t.startTime : t.endTime,
            which === 'start' ? form.startTime : form.endTime,
          )}
      </View>
    </>
  );

  const sheetDate = open === 'endDate' ? form.endDate : form.startDate;
  const sheetTime = open === 'endTime' ? form.endTime : form.startTime;

  return (
    <>
      <Screen
        header={<AppBar title={editId !== null ? t.editTitle : t.title} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={
                !title.trim() || !valid || pending || (repeat === 'weekdays' && days.length === 0)
              }
              onPress={submit}>
              {editId !== null ? t.save : t.submit}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {fromChat && <Note>{params.hint ? t.fromChatHint(params.hint) : t.fromChat}</Note>}
          {!s.calendarLinked && editId === null && !repeating && <Note>{t.noCalendar}</Note>}
          <View className="rounded-card bg-card p-5">
            <Field
              label={t.event}
              value={title}
              onChangeText={setTitle}
              placeholder={t.eventPlaceholder}
              autoFocus={editId === null && !title}
              maxLength={repeating ? REPEAT_TITLE_MAX : EVENT_TITLE_MAX}
            />
            {editId === null && (
              <>
                <Text variant="meta" tone="text3" className="mb-2 mt-5">
                  {t.repeat}
                </Text>
                <View className="flex-row gap-2">
                  {REPEATS.map((k) => (
                    <Pill key={k} size="md" fill on={repeat === k} onPress={() => setRepeat(k)}>
                      {t.repeats[k]}
                    </Pill>
                  ))}
                </View>
                {repeat === 'cycle' && (
                  <View className="mt-3 flex-row flex-wrap gap-2">
                    {CYCLE_DAYS.map((d) => (
                      <Pill key={d} size="md" on={cycle === d} onPress={() => setCycle(d)}>
                        {cycleLabel(d)}
                      </Pill>
                    ))}
                  </View>
                )}
                {repeat === 'weekdays' && (
                  <View className="mt-3 flex-row gap-1.5">
                    {WEEKDAYS.map((d) => (
                      <Pill
                        key={d}
                        size="md"
                        fill
                        on={days.includes(d)}
                        onPress={() => toggleDay(d)}>
                        {weekdayLabel(d)}
                      </Pill>
                    ))}
                  </View>
                )}
              </>
            )}
            {repeat === 'cycle' && (
              <>
                <Text variant="meta" tone="text3" className="mb-2 mt-5">
                  {t.firstDay}
                </Text>
                <View className="flex-row gap-2">
                  {pickerButton('startDate', t.firstDay, dateLabel(form.startDate))}
                </View>
              </>
            )}
            {repeating && (
              <>
                <View className="mt-5">
                  <RepeatTimeField value={repeatTime} onChange={setRepeatTime} />
                </View>
                <Text variant="sub" tone="text3" className="mt-3">
                  {t.repeatNote}
                </Text>
              </>
            )}
            {!repeating && (
              <>
                <View className="mt-5 flex-row items-center">
                  <Text weight="medium" className="flex-1">
                    {t.allDay}
                  </Text>
                  <Toggle
                    label={t.allDay}
                    on={form.allDay}
                    onChange={() => setForm((f) => ({ ...f, allDay: !f.allDay }))}
                  />
                </View>
                {range('start')}
                {range('end')}
                {!valid && (
                  <Text variant="sub" tone="danger" className="mt-2">
                    {t.endBeforeStart}
                  </Text>
                )}
              </>
            )}
            <View className="mt-5">
              <Field
                label={t.place}
                value={place}
                onChangeText={setPlace}
                placeholder={t.placePlaceholder}
                maxLength={PLACE_MAX}
              />
            </View>
          </View>
        </View>
      </Screen>
      <DateSheet
        key={`d${sheetKey}`}
        visible={open === 'startDate' || open === 'endDate'}
        title={open === 'endDate' ? t.endDate : t.startDate}
        value={sheetDate}
        min={open === 'endDate' ? form.startDate : undefined}
        onSave={(v) =>
          open === 'endDate' ? setForm((f) => ({ ...f, endDate: v })) : moveStart({ startDate: v })
        }
        onClose={() => setOpen(null)}
      />
      <TimeSheet
        key={`t${sheetKey}`}
        visible={open === 'startTime' || open === 'endTime'}
        title={open === 'endTime' ? t.endTime : t.startTime}
        value={sheetTime}
        onSave={(v) =>
          open === 'endTime' ? setForm((f) => ({ ...f, endTime: v })) : moveStart({ startTime: v })
        }
        onClose={() => setOpen(null)}
      />
    </>
  );
}
