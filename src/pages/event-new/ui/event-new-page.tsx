import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useCreateEvent, useUpdateEvent } from '@/entities/calendar';
import { useStore } from '@/entities/demo';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BottomCTA, Cta, Field, Note, Screen, Text, Toggle } from '@/shared/ui';

import { dateKey, parseDate } from './date';
import { DateSheet } from './date-sheet';
import { messages } from './messages';
import { TimeSheet } from './time-sheet';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

type Picker = 'startDate' | 'startTime' | 'endDate' | 'endTime';

type EventParams = {
  date?: string;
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
  return { allDay: false, startDate: day, startTime: '19:00', endDate: day, endTime: '20:00' };
}

export function EventNewPage() {
  const s = useStore();
  const t = useT(messages);
  const params = useLocalSearchParams<EventParams>();
  const editId = params.id ? Number(params.id) : null;
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const pending = create.isPending || update.isPending;
  const [form, setForm] = useState(() => initial(params));
  const [title, setTitle] = useState(params.title ?? '');
  const [place, setPlace] = useState(params.location ?? '');
  const [open, setOpen] = useState<Picker | null>(null);
  const [sheetKey, setSheetKey] = useState(0);

  const startAt = parseDate(form.startDate, form.allDay ? '00:00' : form.startTime);
  const endAt = form.allDay
    ? parseDate(form.endDate, '00:00', 1)
    : parseDate(form.endDate, form.endTime);
  const valid = endAt > startAt;

  const show = (p: Picker) => {
    setSheetKey((n) => n + 1);
    setOpen(p);
  };
  const setStartDate = (v: string) =>
    setForm((f) => ({ ...f, startDate: v, endDate: f.endDate < v ? v : f.endDate }));

  const submit = () => {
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
        back();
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
            <Cta disabled={!title.trim() || !valid || pending} onPress={submit}>
              {editId !== null ? t.save : t.submit}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {!s.calendarLinked && editId === null && <Note>{t.noCalendar}</Note>}
          <View className="rounded-card bg-card p-5">
            <Field
              label={t.event}
              value={title}
              onChangeText={setTitle}
              placeholder={t.eventPlaceholder}
            />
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
            <View className="mt-5">
              <Field
                label={t.place}
                value={place}
                onChangeText={setPlace}
                placeholder={t.placePlaceholder}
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
        onSave={(v) =>
          open === 'endDate' ? setForm((f) => ({ ...f, endDate: v })) : setStartDate(v)
        }
        onClose={() => setOpen(null)}
      />
      <TimeSheet
        key={`t${sheetKey}`}
        visible={open === 'startTime' || open === 'endTime'}
        title={open === 'endTime' ? t.endTime : t.startTime}
        value={sheetTime}
        onSave={(v) =>
          setForm((f) => (open === 'endTime' ? { ...f, endTime: v } : { ...f, startTime: v }))
        }
        onClose={() => setOpen(null)}
      />
    </>
  );
}
