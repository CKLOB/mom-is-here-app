import { router, useLocalSearchParams } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StateGate, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { todayLabel } from '@/shared/lib/today-label';
import {
  Chips,
  Cta,
  EmptyState,
  Icon,
  Illust,
  ListCard,
  SectionTitle,
  Text,
  TopTabs,
} from '@/shared/ui';

import { messages } from './messages';
import { PushPrompt } from './push-prompt';
import { Routine } from './routine';
import { Today } from './today';

const TAB_KEYS = ['today', 'routine'] as const;
const VIEW_KEYS = ['chores', 'cal'] as const;

const pairs = <K extends string>(keys: readonly K[], labels: Record<K, string>) =>
  keys.map((k) => [k, labels[k]] as const);

export function LifePage() {
  const t = useT(messages);
  const params = useLocalSearchParams<{ tab?: string; view?: string }>();
  const tab = params.tab === 'routine' ? 'routine' : 'today';
  const view = params.view === 'cal' ? 'cal' : 'chores';
  const demoState = useStore((s) => s.demoState);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const listY = useRef(0);
  const showChips = tab === 'routine' && demoState === 'normal';

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <MainHeader />
      <TopTabs
        items={pairs(TAB_KEYS, t.tabs)}
        value={tab}
        onChange={(k) =>
          router.setParams(
            k === 'routine' ? { tab: 'routine' } : { tab: undefined, view: undefined },
          )
        }
      />
      {showChips && (
        <Chips
          items={pairs(VIEW_KEYS, t.views)}
          value={view}
          onChange={(v) => router.setParams({ view: v === 'cal' ? 'cal' : undefined })}
        />
      )}
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName={cn('px-4 pb-10', !showChips && 'pt-4')}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {tab === 'today' ? (
          <StateGate className="" empty={<FirstDay />}>
            <Today
              onListLayout={(y) => (listY.current = y)}
              onScrollToList={() =>
                scrollRef.current?.scrollTo({ y: Math.max(0, listY.current - 12), animated: true })
              }
            />
          </StateGate>
        ) : (
          <StateGate className="" skeleton="tiles" empty={<NoRoutine />}>
            <Routine view={view} />
          </StateGate>
        )}
      </ScrollView>
      <PushPrompt />
    </View>
  );
}

const STEP_GO: (() => void)[] = [
  () => router.push('/routine/new'),
  () => router.push('/my'),
  () => router.push('/parents'),
  () => router.push({ pathname: '/family', params: { tab: 'feed' } }),
];

function FirstDay() {
  const m = useT(messages);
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
      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            0/{m.steps.length}
          </Text>
        }>
        {m.getStarted}
      </SectionTitle>
      <ListCard>
        {m.steps.map(([t, d], i) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            onPress={STEP_GO[i]}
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
    </View>
  );
}

function NoRoutine() {
  const t = useT(messages);
  return (
    <EmptyState art="calendar" title={t.noRoutineTitle} sub={t.noRoutineSub}>
      <Cta onPress={() => router.push('/routine/new')}>{t.addRoutine}</Cta>
    </EmptyState>
  );
}
