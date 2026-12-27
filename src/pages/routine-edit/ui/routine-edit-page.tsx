import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useSchedules } from '@/entities/calendar';
import { useStore } from '@/entities/demo';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  RepeatTimeField,
  WEEKDAYS,
  cycleLabel,
  dueDay,
  dueLabel,
  nextDueAt,
  useRoutineActions,
  useRoutineCategories,
  useRoutines,
  weekdayLabel,
  weekdaysLabel,
  type RepeatBody,
  type Routine,
  type RoutineCategory,
  type UpdateRoutineBody,
  type Weekday,
} from '@/entities/routine';
import { ApiError } from '@/shared/api';
import { motion } from '@/shared/config';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Cta,
  ErrorState,
  Field,
  Note,
  Pill,
  Screen,
  Skeleton,
  Text,
  Toggle,
} from '@/shared/ui';

import { messages } from './messages';

const LAST = ['0', '1', '3', '7', '?'] as const;
const REPEATS = ['once', 'cycle', 'weekdays'] as const;
const DUE_IN = [0, 1, 2, 7] as const;
const DAY = 86_400_000;
const NAME_MAX = 50;
const PLACE_MAX = 100;

type Detail = { repeatTime: string | null; location: string | null };

const NO_DETAIL: Detail = { repeatTime: null, location: null };

const localDate = (offset: number) => {
  const d = new Date(Date.now() + offset * DAY);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const rise = FadeIn.duration(motion.rise);

const sameDays = (a: readonly Weekday[], b: readonly Weekday[]) =>
  a.length === b.length && a.every((d) => b.includes(d));

export function RoutineEditPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const t = useT(messages);
  const routines = useRoutines();
  if (!id) return <RoutineForm />;
  const routine = routines.data?.find((r) => r.id === Number(id));
  if (routine?.oneTime) return <RoutineForm routine={routine} />;
  if (routine) return <RepeatEditor routine={routine} />;
  return (
    <Screen header={<AppBar title={t.editTitle} onBack={back} />}>
      {routines.isPending ? (
        <Skeleton variant="list" />
      ) : (
        <ErrorState onRetry={() => routines.refetch()} />
      )}
    </Screen>
  );
}

function RepeatEditor({ routine }: { routine: Routine }) {
  const t = useT(messages);
  const [day] = useState(() => dueDay(routine));
  const query = useSchedules(day, day);
  if (query.isFetchedAfterMount && query.data) {
    const found = query.data.schedules.find((s) => s.kind === 'REPEAT' && s.id === routine.id);
    const detail = found?.kind === 'REPEAT' ? found : null;
    return <RoutineForm routine={routine} detail={detail} />;
  }
  if (query.error instanceof ApiError && query.error.status === 400)
    return <RoutineForm routine={routine} detail={null} />;
  return (
    <Screen header={<AppBar title={t.editTitle} onBack={back} />}>
      {query.isError && !query.isFetching ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : (
        <Skeleton variant="list" />
      )}
    </Screen>
  );
}

function RoutineForm({
  routine,
  detail = NO_DETAIL,
}: {
  routine?: Routine;
  detail?: Detail | null;
}) {
  const params = useLocalSearchParams<{ name?: string; hint?: string; from?: string }>();
  const t = useT(messages);
  const categories = useRoutineCategories();
  const fromChat = params.from === 'chat';
  const showToast = useStore((s) => s.showToast);
  const { create, update } = useRoutineActions();
  const initialDays = routine?.weekdays ?? [];
  const [name, setName] = useState(routine?.name ?? params.name ?? '');
  const [area, setArea] = useState<RoutineCategory>('OTHER');
  const [repeat, setRepeat] = useState<(typeof REPEATS)[number]>(
    routine?.oneTime ? 'once' : initialDays.length ? 'weekdays' : 'cycle',
  );
  const [dueIn, setDueIn] = useState<number>(0);
  const repeats = REPEATS.filter((k) => k !== 'once' || !routine || routine.oneTime);
  const [cycle, setCycle] = useState<number>(routine?.cycleDays ?? DEFAULT_CYCLE_DAYS);
  const [days, setDays] = useState<Weekday[]>(initialDays);
  const [last, setLast] = useState<string>('0');
  const [remind, setRemind] = useState(routine?.notificationEnabled ?? true);
  const [time, setTime] = useState(detail?.repeatTime ?? null);
  const [place, setPlace] = useState(detail?.location ?? '');
  const extra = { repeatTime: time ?? undefined, location: place.trim() || undefined };
  const cycles = [...new Set<number>([...CYCLE_DAYS, cycle])].sort((a, b) => a - b);
  const weekly = repeat === 'weekdays';
  const once = repeat === 'once';
  const toggleDay = (d: Weekday) =>
    setDays((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));

  const createRoutine = () => {
    const n = name.trim();
    if (once) {
      const dueOn = localDate(dueIn);
      create
        .mutateAsync({ name: n, category: area, dueOn, notificationEnabled: remind })
        .catch(() => showToast(t.createFailed(n)));
      showToast(t.createdOnce(n, dueLabel(new Date(`${dueOn}T18:00:00`).toISOString())));
    } else if (weekly) {
      create
        .mutateAsync({
          name: n,
          category: area,
          weekdays: days,
          notificationEnabled: remind,
          ...extra,
        })
        .catch(() => showToast(t.createFailed(n)));
      showToast(t.createdWeekly(n, weekdaysLabel(days)));
    } else {
      const now = new Date().toISOString();
      const lastDoneAt =
        last === '?' ? undefined : new Date(Date.now() - Number(last) * 86_400_000).toISOString();
      create
        .mutateAsync({
          name: n,
          category: area,
          initialCycleDays: cycle,
          lastDoneAt,
          notificationEnabled: remind,
          ...extra,
        })
        .catch(() => showToast(t.createFailed(n)));
      showToast(t.created(n, dueLabel(nextDueAt(lastDoneAt ?? now, cycle))));
    }
    if (fromChat && router.canGoBack()) router.back();
    else router.replace({ pathname: '/', params: { tab: 'routine' } });
  };

  const saveRoutine = (r: Routine) => {
    const n = name.trim();
    const body: UpdateRoutineBody = {};
    const detailChanged =
      !once &&
      !!detail &&
      (time !== detail.repeatTime || place.trim() !== (detail.location ?? '').trim());
    const title = { title: n, ...extra };
    const put: RepeatBody | undefined = !detailChanged
      ? undefined
      : weekly
        ? { ...title, repeat: 'WEEKDAYS', weekdays: days }
        : { ...title, repeat: 'CYCLE', cycleDays: cycle };
    if (n !== r.name) body.name = n;
    if (weekly && !sameDays(days, r.weekdays ?? [])) body.weekdays = days;
    if (repeat === 'cycle' && (r.oneTime || r.weekdays?.length || cycle !== r.cycleDays))
      body.cycleDays = cycle;
    if (remind !== (r.notificationEnabled ?? true)) body.notificationEnabled = remind;
    if (put && !r.oneTime) {
      delete body.name;
      delete body.weekdays;
      delete body.cycleDays;
    }
    if (put || Object.keys(body).length) {
      update.mutate({ id: r.id, body, repeat: put }, { onError: () => showToast(t.saveFailed) });
      showToast(t.saved(n));
    }
    back();
  };

  const busy = routine ? update.isPending : create.isPending;
  return (
    <Screen
      header={<AppBar title={routine ? t.editTitle : t.title} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta
            disabled={!name.trim() || (weekly && !days.length) || busy}
            onPress={() => (routine ? saveRoutine(routine) : createRoutine())}>
            {routine ? t.save : t.create}
          </Cta>
        </BottomCTA>
      }>
      <View className="gap-3">
        {fromChat && <Note>{params.hint ? t.fromChatHint(params.hint) : t.fromChat}</Note>}
        <View className="rounded-card bg-card p-5">
          <Field
            label={t.nameLabel}
            value={name}
            onChangeText={setName}
            placeholder={t.namePlaceholder}
            maxLength={NAME_MAX}
          />
          {!routine && (
            <>
              <Text variant="meta" tone="text3" className="mt-5">
                {t.category}
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {categories.map(([k, l]) => (
                  <Pill key={k} size="md" on={area === k} onPress={() => setArea(k)}>
                    {l}
                  </Pill>
                ))}
              </View>
            </>
          )}
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {t.cycle}
          </Text>
          <View className="mt-2 flex-row gap-2">
            {repeats.map((k) => (
              <Pill key={k} size="md" fill on={repeat === k} onPress={() => setRepeat(k)}>
                {t.repeat[k]}
              </Pill>
            ))}
          </View>
          {once ? (
            routine ? (
              <Text variant="sub" tone="text3" className="mt-3">
                {t.onceDue(dueLabel(routine.nextDueAt))}
              </Text>
            ) : (
              <View className="mt-3 flex-row flex-wrap gap-2">
                {DUE_IN.map((d) => (
                  <Pill key={d} size="md" on={dueIn === d} onPress={() => setDueIn(d)}>
                    {t.dueIn[d]}
                  </Pill>
                ))}
              </View>
            )
          ) : weekly ? (
            <View className="mt-3 flex-row gap-1.5">
              {WEEKDAYS.map((d) => (
                <Pill key={d} size="md" fill on={days.includes(d)} onPress={() => toggleDay(d)}>
                  {weekdayLabel(d)}
                </Pill>
              ))}
            </View>
          ) : (
            <View className="mt-3 flex-row flex-wrap gap-2">
              {cycles.map((d) => (
                <Pill key={d} size="md" on={cycle === d} onPress={() => setCycle(d)}>
                  {cycleLabel(d)}
                </Pill>
              ))}
            </View>
          )}
          {weekly && !time && (
            <Text variant="sub" tone="text3" className="mt-3">
              {t.weekdaysNote}
            </Text>
          )}
          {!routine && repeat === 'cycle' && (
            <>
              <Text variant="meta" tone="text3" className="mt-5">
                {t.lastDone}
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {LAST.map((k) => (
                  <Pill key={k} size="md" on={last === k} onPress={() => setLast(k)}>
                    {t.last[k]}
                  </Pill>
                ))}
              </View>
              {last === '?' && (
                <Animated.View entering={rise}>
                  <Note className="mt-3">{t.unknownNote}</Note>
                </Animated.View>
              )}
            </>
          )}
        </View>
        {!once && detail && (
          <View className="rounded-card bg-card p-5">
            <RepeatTimeField value={time} onChange={setTime} notify={remind} />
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
        )}
        <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="flex-1">
            <Text weight="medium">{t.remind}</Text>
            <Text variant="sub" tone="text2" className="mt-0.5">
              {t.remindSub}
            </Text>
          </View>
          <Toggle label={t.remindLabel} on={remind} onChange={() => setRemind(!remind)} />
        </View>
      </View>
    </Screen>
  );
}
