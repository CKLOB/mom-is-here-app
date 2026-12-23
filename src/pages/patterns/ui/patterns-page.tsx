import { router } from 'expo-router';
import { View } from 'react-native';

import { cycleLabel, useRoutines } from '@/entities/routine';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Cta,
  EmptyState,
  ErrorState,
  Illust,
  Screen,
  Skeleton,
  Tag,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const dayLabel = (iso: string, date: (mo: number, d: number) => string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : date(d.getMonth() + 1, d.getDate());
};

export function PatternsPage() {
  const t = useT(messages);
  const routines = useRoutines();
  const list = routines.data ?? [];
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
      {routines.isPending ? (
        <View className="pt-3">
          <Skeleton variant="list" />
        </View>
      ) : routines.isError ? (
        <ErrorState onRetry={() => routines.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState art="calendar" title={t.emptyTitle} sub={t.emptySub}>
          <Cta onPress={() => router.push('/routine/new')}>{t.newRoutine}</Cta>
        </EmptyState>
      ) : (
        <View className="gap-2.5 pt-3">
          {list.map((r) => (
            <View key={r.id} className="rounded-card bg-card px-5 py-4">
              <Text variant="meta" tone="text3">
                {r.name}
              </Text>
              <View className="mt-1 flex-row items-center justify-between gap-2">
                <Text weight="medium" className="flex-1">
                  {cycleLabel(r.cycleDays, r.weekdays)}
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
                <Text variant="sub" tone="text3" className="mt-1">
                  {t.notEnough}
                </Text>
              )}
              <Text variant="sub" tone="text3" className="mt-0.5">
                {r.lastCompletedAt ? t.lastDone(dayLabel(r.lastCompletedAt, t.date)) : t.neverDone}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
