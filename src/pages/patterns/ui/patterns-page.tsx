import { router } from 'expo-router';
import { Alert, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  useLifePatternActions,
  useLifePatterns,
  type RoutineHabit,
  type RoutinePattern,
} from '@/entities/life-pattern';
import { cycleLabel, useRoutines } from '@/entities/routine';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Cta,
  EmptyState,
  ErrorState,
  Illust,
  ListCard,
  Screen,
  SectionTitle,
  Skeleton,
  Tag,
  Text,
  Toggle,
} from '@/shared/ui';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const dayLabel = (iso: string, date: (mo: number, d: number) => string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : date(d.getMonth() + 1, d.getDate());
};

function HabitLine({ habit }: { habit: RoutineHabit }) {
  const t = useT(messages);
  const text =
    habit.status === 'READY'
      ? habit.message
      : habit.status === 'NOT_ENOUGH_RECORDS'
        ? t.habitNeed(Math.max(1, habit.requiredCount - habit.recordCount))
        : t.habitNone;
  if (!text) return null;
  return (
    <Text variant="sub" tone={habit.status === 'READY' ? 'text2' : 'text3'} className="mt-1">
      {text}
    </Text>
  );
}

export function PatternsPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const routines = useRoutines();
  const patterns = useLifePatterns();
  const { setEnabled } = useLifePatternActions();
  const list = routines.data ?? [];
  const data = patterns.data;
  const on = data?.enabled ?? false;
  const off = patterns.isSuccess && !on;
  const byRoutine = new Map<number, RoutinePattern>(
    on ? (data?.routines ?? []).map((p) => [p.routineId, p]) : [],
  );

  const toggle = () => {
    if (setEnabled.isPending) return;
    const save = (enabled: boolean) =>
      setEnabled.mutate(enabled, {
        onSuccess: () => showToast(enabled ? t.analysisOn : t.analysisOff),
        onError: () => showToast(t.saveFailed),
      });
    if (!on) return save(true);
    Alert.alert(t.offTitle, t.offBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.offConfirm, style: 'destructive', onPress: () => save(false) },
    ]);
  };

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />}>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="calendar" size={96} glow />
        </View>
        <Text variant="title" className="mt-2">
          {t.heading}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          {t.body}
        </Text>
      </View>

      {patterns.isSuccess && (
        <>
          <SectionTitle>{t.weekTitle}</SectionTitle>
          <View className="rounded-card bg-card px-5 py-4">
            {!on ? (
              <Text tone="text2">{t.offNote}</Text>
            ) : (
              <>
                <Text weight="medium">
                  {data?.weekly?.status === 'READY' && data.weekly.message
                    ? data.weekly.message
                    : t.weekEmpty}
                </Text>
                {data?.calendarIntegrated && data.busyDay?.busy && (
                  <Text variant="sub" tone="text2" className="mt-1">
                    {t.busyTomorrow(data.busyDay.eventCount)}
                  </Text>
                )}
              </>
            )}
          </View>
        </>
      )}

      <SectionTitle>{t.routinesTitle}</SectionTitle>
      {routines.isPending ? (
        <Skeleton variant="list" />
      ) : routines.isError ? (
        <ErrorState onRetry={() => routines.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState art="calendar" title={t.emptyTitle} sub={t.emptySub}>
          <Cta onPress={() => router.push({ pathname: '/event/new', params: { repeat: 'cycle' } })}>
            {t.newRoutine}
          </Cta>
        </EmptyState>
      ) : (
        <View className="gap-2.5">
          {list.map((r) => {
            const p = byRoutine.get(r.id);
            return (
              <View key={r.id} className="rounded-card bg-card px-5 py-4">
                <Text variant="meta" tone="text3">
                  {r.name}
                </Text>
                <View className="mt-1 flex-row items-center justify-between gap-2">
                  <Text weight="medium" className="flex-1">
                    {cycleLabel(r.cycleDays, r.weekdays, r.oneTime)}
                  </Text>
                  <Tag>{t.setByMe}</Tag>
                </View>
                {r.recordedCycleDays ? (
                  <View className="mt-1 flex-row items-center justify-between gap-2">
                    <Text variant="sub" tone="text2" className="flex-1">
                      {t.recordedCycle(r.recordedCycleDays)}
                    </Text>
                    <Tag tone="line">{t.recorded}</Tag>
                  </View>
                ) : (
                  !off && (
                    <Text variant="sub" tone="text3" className="mt-1">
                      {t.notEnough}
                    </Text>
                  )
                )}
                {p?.habit && <HabitLine habit={p.habit} />}
                {p?.postponement?.status === 'READY' && !!p.postponement.message && (
                  <Text variant="sub" tone="text2" className="mt-1">
                    {p.postponement.message}
                  </Text>
                )}
                <Text variant="sub" tone="text3" className="mt-0.5">
                  {r.lastCompletedAt
                    ? t.lastDone(dayLabel(r.lastCompletedAt, t.date))
                    : t.neverDone}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {patterns.isSuccess && (
        <>
          <SectionTitle>{t.settingTitle}</SectionTitle>
          <ListCard>
            <View className="flex-row items-center gap-3 px-5 py-4">
              <View className="flex-1">
                <Text weight="medium">{t.analysis}</Text>
                <Text variant="sub" tone="text3">
                  {t.analysisSub}
                </Text>
              </View>
              <Toggle label={t.analysis} on={on} onChange={toggle} />
            </View>
          </ListCard>
        </>
      )}
    </Screen>
  );
}
