import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useGuide, useGuideRoutine, useSetGuideItem, type GuideItem } from '@/entities/guide';
import { CYCLE_DAYS, DEFAULT_CYCLE_DAYS, ROUTINE_CATEGORIES, cycleLabel } from '@/entities/routine';
import { useShoppingActions } from '@/entities/shopping';
import { cn } from '@/shared/lib/cn';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import {
  AppBar,
  BottomCTA,
  Check,
  Chips,
  Cta,
  ErrorState,
  Icon,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
} from '@/shared/ui';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/knowhow'));

function Items({
  title,
  items,
  numbered,
  onToggle,
}: {
  title: string;
  items: GuideItem[];
  numbered?: boolean;
  onToggle: (item: GuideItem) => void;
}) {
  if (items.length === 0) return null;
  const done = items.filter((i) => i.checked).length;
  return (
    <>
      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            {done}/{items.length}
          </Text>
        }>
        {title}
      </SectionTitle>
      <ListCard>
        {items.map((it, i) => (
          <View key={it.id} className={cn('flex-row gap-3.5 px-5 py-4', i > 0 && DIVIDER)}>
            <Check on={it.checked} onPress={() => onToggle(it)} label={it.content} />
            <Text className={cn('min-w-0 flex-1', it.checked && 'opacity-40')}>
              {numbered ? `${i + 1}. ` : ''}
              {it.content}
            </Text>
          </View>
        ))}
      </ListCard>
    </>
  );
}

/** 내가 받은 맞춤 가이드: 준비물 · 단계 · 마친 뒤 확인을 체크하며 따라 한다 */
export function MyGuidePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const guideId = Number(id);
  const showToast = useStore((s) => s.showToast);
  const guide = useGuide(Number.isFinite(guideId) ? guideId : undefined);
  const setItem = useSetGuideItem(guideId);
  const routine = useGuideRoutine(guideId);
  const { add } = useShoppingActions();
  const [sheet, setSheet] = useState(false);
  const [category, setCategory] = useState<(typeof ROUTINE_CATEGORIES)[number][0]>('OTHER');
  const [cycle, setCycle] = useState<number>(DEFAULT_CYCLE_DAYS);

  const g = guide.data;
  if (guide.isPending)
    return (
      <Screen header={<AppBar title="맞춤 가이드" onBack={goBack} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (guide.isError || !g)
    return (
      <Screen header={<AppBar title="맞춤 가이드" onBack={goBack} />}>
        <ErrorState onRetry={() => guide.refetch()} />
      </Screen>
    );

  const toggle = (it: GuideItem) =>
    setItem.mutate(
      { itemId: it.id, checked: !it.checked },
      { onError: () => showToast('저장하지 못했어요. 다시 시도해 주세요') },
    );
  // 아직 체크하지 않은 준비물만 장보기에 담는다
  const need = g.supplies.filter((s) => !s.checked);
  const addSupplies = () => {
    need.forEach((s) =>
      add.mutate(
        { name: s.content },
        { onError: () => showToast(`${s.content}을(를) 담지 못했어요`) },
      ),
    );
    showToast(`준비물 ${need.length}개를 장보기에 담았어요`);
  };

  return (
    <>
      <Screen
        header={<AppBar title="맞춤 가이드" onBack={goBack} />}
        contentClassName="pb-6"
        footer={
          <BottomCTA>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Cta tone="fill" disabled={need.length === 0} onPress={addSupplies}>
                  준비물 담기
                </Cta>
              </View>
              <View className="flex-1">
                <Cta disabled={!!g.routineTaskId} onPress={() => setSheet(true)}>
                  {g.routineTaskId ? '할 일에 추가됨' : '할 일로 추가'}
                </Cta>
              </View>
            </View>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card px-5 pb-5 pt-5">
          <Text variant="meta" tone="text3">
            내 상황에 맞춘 안내
          </Text>
          <Text variant="title" accessibilityRole="header" className="mt-1">
            {g.title}
          </Text>
        </View>

        <Items title="준비물" items={g.supplies} onToggle={toggle} />
        <Items title="단계별 안내" items={g.steps} numbered onToggle={toggle} />
        <Items title="마친 뒤 확인" items={g.checklist} onToggle={toggle} />

        {g.sources.length > 0 && (
          <>
            <SectionTitle>근거 출처</SectionTitle>
            <ListCard>
              {g.sources.map((s, i) => (
                <Pressable
                  key={s.sourceUrl + i}
                  accessibilityRole="button"
                  onPress={() =>
                    openExternalUrl(s.sourceUrl).catch(() => showToast('원문을 열지 못했어요'))
                  }
                  className={cn(
                    'flex-row items-center gap-3 px-5 py-4 active:bg-inset',
                    i > 0 && DIVIDER,
                  )}>
                  <View className="min-w-0 flex-1">
                    <Text variant="meta" tone="text3">
                      {s.category}
                    </Text>
                    <Text weight="medium" numberOfLines={1}>
                      {s.title}
                    </Text>
                    <Text variant="sub" tone="text2" numberOfLines={1}>
                      {s.sourceName}
                    </Text>
                  </View>
                  <Icon name="externalLink" size={16} className="text-text-3" />
                </Pressable>
              ))}
            </ListCard>
          </>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/parents')}
          className="mt-3 w-full items-center py-3 active:opacity-70">
          <Text variant="sub" tone="text3">
            막히면 엄빠에게 물어보기
          </Text>
        </Pressable>
      </Screen>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <Text variant="head">반복 할 일로 추가할까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          “{g.title}”을(를) 정해 둔 주기마다 알려드려요.
        </Text>
        <Text variant="meta" tone="text3" className="mt-4">
          분야
        </Text>
        <View className="-mx-4">
          <Chips items={ROUTINE_CATEGORIES} value={category} onChange={setCategory} />
        </View>
        <Text variant="meta" tone="text3" className="mt-2">
          처음 주기
        </Text>
        <View className="-mx-4">
          <Chips
            items={CYCLE_DAYS.map((d) => [String(d), cycleLabel(d)] as const)}
            value={String(cycle)}
            onChange={(v) => setCycle(Number(v))}
          />
        </View>
        <Note className="mt-3">주기는 실제로 한 기록을 보고 서버가 조금씩 맞춰 가요.</Note>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setSheet(false)}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              disabled={routine.isPending}
              onPress={() =>
                routine.mutate(
                  { category, initialCycleDays: cycle },
                  {
                    onSuccess: () => {
                      setSheet(false);
                      showToast('할 일에 추가했어요');
                    },
                    onError: () => showToast('추가하지 못했어요. 다시 시도해 주세요'),
                  },
                )
              }>
              추가하기
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
