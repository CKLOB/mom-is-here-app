import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Pressable, View } from 'react-native';

import { StateGate } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { todayLabel } from '@/shared/lib/today-label';
import {
  Cta,
  EmptyState,
  Icon,
  Illust,
  ListCard,
  Screen,
  SectionTitle,
  Text,
  TopTabs,
} from '@/shared/ui';

import { messages } from './messages';
import { PushPrompt } from './push-prompt';
import { Routine } from './routine';
import { Today } from './today';
import { useConnectCalendar } from './use-connect-calendar';

const TAB_KEYS = ['today', 'routine'] as const;

const pairs = <K extends string>(keys: readonly K[], labels: Record<K, string>) =>
  keys.map((k) => [k, labels[k]] as const);

export function LifePage() {
  const t = useT(messages);
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'routine' ? 'routine' : 'today';
  const qc = useQueryClient();

  return (
    <>
      <Screen
        onRefresh={() => qc.refetchQueries({ type: 'active' })}
        header={
          <>
            <MainHeader />
            <TopTabs
              items={pairs(TAB_KEYS, t.tabs)}
              value={tab}
              onChange={(k) =>
                router.setParams(k === 'routine' ? { tab: 'routine' } : { tab: undefined })
              }
            />
          </>
        }
        contentClassName="pt-4">
        {tab === 'today' ? (
          <StateGate className="" empty={<FirstDay />}>
            <Today />
          </StateGate>
        ) : (
          <StateGate className="" skeleton="tiles" empty={<NoRoutine />}>
            <Routine />
          </StateGate>
        )}
      </Screen>
      <PushPrompt />
    </>
  );
}

const STEP_GO: (() => void)[] = [
  () => router.push({ pathname: '/event/new', params: { repeat: 'cycle' } }),
  () => router.push('/parents'),
  () => router.push({ pathname: '/family', params: { tab: 'feed' } }),
];

function FirstDay() {
  const m = useT(messages);
  const calendar = useConnectCalendar();
  const go = [STEP_GO[0], calendar.connect, ...STEP_GO.slice(1)];
  return (
    <View className="gap-3">
      <View className="rounded-card bg-card px-5 pb-5 pt-6">
        <Text variant="meta" tone="text3">
          {todayLabel()}
        </Text>
        <Text variant="title" className="mt-2">
          {m.firstDayTitle}
        </Text>
        <View className="items-center pb-1 pt-5">
          <Illust name="list" size={104} glow />
        </View>
      </View>
      <View className="flex-row items-center gap-4 rounded-card bg-card px-5 py-4">
        <Illust name="umbrella" size={44} />
        <View className="min-w-0 flex-1">
          <Text weight="medium">{m.weatherNoRecord}</Text>
          <Text variant="meta" weight="medium" tone="accent" className="mt-0.5">
            {m.weatherSample}
          </Text>
        </View>
      </View>
      <SectionTitle>{m.getStarted}</SectionTitle>
      <ListCard>
        {m.steps.map(([t, d], i) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            onPress={go[i]}
            className={cn(
              'flex-row items-center gap-3.5 px-5 py-4 active:bg-inset',
              // ds-ok: 리스트 행 구분선
              i > 0 && 'border-t border-divider',
            )}>
            <View className="size-6 shrink-0 items-center justify-center rounded-chip bg-fill">
              <Text variant="meta" weight="semibold" tone="text2">
                {i + 1}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text weight="medium">{t}</Text>
              <Text variant="sub" tone="text3" className="mt-0.5">
                {d}
              </Text>
            </View>
            <Icon name="chevronRight" size={20} className="shrink-0 text-text-off" />
          </Pressable>
        ))}
      </ListCard>
      {calendar.sheet}
    </View>
  );
}

function NoRoutine() {
  const t = useT(messages);
  return (
    <EmptyState art="calendar" title={t.noRoutineTitle} sub={t.noRoutineSub}>
      <Cta onPress={() => router.push('/event/new')}>{t.addEvent}</Cta>
    </EmptyState>
  );
}
