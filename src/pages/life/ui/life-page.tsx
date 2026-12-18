import { router, useLocalSearchParams } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StateGate, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { cn } from '@/shared/lib/cn';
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

import { Routine } from './routine';
import { Today } from './today';

const TABS = [
  ['today', '오늘'],
  ['routine', '루틴'],
] as const;
const VIEWS = [
  ['chores', '집안일'],
  ['cal', '캘린더'],
] as const;

export function LifePage() {
  const params = useLocalSearchParams<{ tab?: string; view?: string }>();
  const tab = params.tab === 'routine' ? 'routine' : 'today';
  const view = params.view === 'cal' ? 'cal' : 'chores';
  const demoState = useStore((s) => s.demoState);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const listY = useRef(0);
  // 웹처럼 집안일/캘린더 칩은 루틴 본문이 보일 때만 (로딩·오류·빈 상태에선 숨김)
  const showChips = tab === 'routine' && demoState === 'normal';

  // Screen은 스크롤 ref를 내주지 않아 히어로 CTA → 목록 스크롤을 위해 같은 골격을 직접 그린다
  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <MainHeader />
      <TopTabs
        items={TABS}
        value={tab}
        onChange={(k) =>
          router.setParams(
            k === 'routine' ? { tab: 'routine' } : { tab: undefined, view: undefined },
          )
        }
      />
      {showChips && (
        <Chips
          items={VIEWS}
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
    </View>
  );
}

const STEPS: [string, string, () => void][] = [
  ['빨래 · 분리수거 주기 알려주기', '차례가 되면 먼저 알려줘요', () => router.push('/routine/new')],
  ['캘린더 연결하기', '일정에 맞춰 준비물을 챙겨줘요', () => router.push('/my')],
  ['엄빠에게 첫 질문 해보기', '요리, 세탁, 청소 뭐든', () => router.push('/parents')],
  [
    '가족 초대하기',
    '선택 · 안 해도 모든 기능을 써요',
    () => router.push({ pathname: '/family', params: { tab: 'feed' } }),
  ],
];

/** 가입 직후: 기록이 없을 때의 오늘 화면 */
function FirstDay() {
  return (
    <View className="gap-3">
      <View className="rounded-card bg-card px-5 pb-5 pt-6">
        <Text variant="meta" tone="text3">
          {todayLabel()}
        </Text>
        <Text variant="title" className="mt-2">
          {'반가워요! 아직 챙길 게 없어요\n몇 가지만 알려주면 내일부터 먼저 챙길게요'}
        </Text>
        <View className="items-center pb-1 pt-5">
          <Illust name="list" size={104} glow />
        </View>
      </View>
      <View className="flex-row items-center gap-4 rounded-card bg-card px-5 py-4">
        <Illust name="umbrella" size={44} />
        <View className="min-w-0 flex-1">
          <Text weight="medium">날씨는 기록 없이도 챙겨요</Text>
          <Text variant="meta" weight="medium" tone="accent" className="mt-0.5">
            오늘 15시부터 비 · 우산 챙기기
          </Text>
        </View>
      </View>
      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            0/{STEPS.length}
          </Text>
        }>
        시작하기
      </SectionTitle>
      <ListCard>
        {STEPS.map(([t, d, go], i) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            onPress={go}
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
  return (
    <EmptyState
      art="calendar"
      title="아직 등록한 루틴이 없어요"
      sub={'빨래, 분리수거처럼 반복되는 일을 알려주면\n차례가 됐을 때 먼저 알려줘요'}>
      <Cta onPress={() => router.push('/routine/new')}>루틴 추가하기</Cta>
    </EmptyState>
  );
}
