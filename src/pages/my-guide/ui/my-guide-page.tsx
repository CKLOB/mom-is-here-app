import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useGuide, useGuideRoutine, useSetGuideItem, type GuideItem } from '@/entities/guide';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  cycleLabel,
  useRoutineCategories,
  type RoutineCategory,
} from '@/entities/routine';
import { useShoppingActions } from '@/entities/shopping';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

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

export function MyGuidePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const guideId = Number(id);
  const t = useT(messages);
  const routineCategories = useRoutineCategories();
  const showToast = useStore((s) => s.showToast);
  const guide = useGuide(Number.isFinite(guideId) ? guideId : undefined);
  const setItem = useSetGuideItem(guideId);
  const routine = useGuideRoutine(guideId);
  const { add } = useShoppingActions();
  const [sheet, setSheet] = useState(false);
  const [category, setCategory] = useState<RoutineCategory>('OTHER');
  const [cycle, setCycle] = useState<number>(DEFAULT_CYCLE_DAYS);

  const g = guide.data;
  if (guide.isPending)
    return (
      <Screen header={<AppBar title={t.title} onBack={goBack} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (guide.isError || !g)
    return (
      <Screen header={<AppBar title={t.title} onBack={goBack} />}>
        <ErrorState onRetry={() => guide.refetch()} />
      </Screen>
    );

  const toggle = (it: GuideItem) =>
    setItem.mutate(
      { itemId: it.id, checked: !it.checked },
      { onError: () => showToast(t.saveFailed) },
    );
  const need = g.supplies.filter((s) => !s.checked);
  const addSupplies = async () => {
    const results = await Promise.allSettled(need.map((s) => add.mutateAsync({ name: s.content })));
    const ok = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.length - ok;
    showToast(failed === 0 ? t.added(ok) : ok === 0 ? t.addAllFailed : t.addedPartly(ok, failed));
  };

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={goBack} />}
        contentClassName="pb-6"
        footer={
          <BottomCTA>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Cta
                  tone="fill"
                  disabled={need.length === 0 || add.isPending}
                  onPress={addSupplies}>
                  {t.addSupplies}
                </Cta>
              </View>
              <View className="flex-1">
                <Cta disabled={!!g.routineTaskId} onPress={() => setSheet(true)}>
                  {g.routineTaskId ? t.inTasks : t.addTask}
                </Cta>
              </View>
            </View>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card px-5 pb-5 pt-5">
          <Text variant="meta" tone="text3">
            {t.forYou}
          </Text>
          <Text variant="title" accessibilityRole="header" className="mt-1">
            {g.title}
          </Text>
        </View>

        <Items title={t.supplies} items={g.supplies} onToggle={toggle} />
        <Items title={t.steps} items={g.steps} numbered onToggle={toggle} />
        <Items title={t.checklist} items={g.checklist} onToggle={toggle} />

        {g.sources.length > 0 && (
          <>
            <SectionTitle>{t.sources}</SectionTitle>
            <ListCard>
              {g.sources.map((s, i) => (
                <Pressable
                  key={s.sourceUrl + i}
                  accessibilityRole="button"
                  onPress={() => openExternalUrl(s.sourceUrl).catch(() => showToast(t.openFailed))}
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
            {t.askParents}
          </Text>
        </Pressable>
      </Screen>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <Text variant="head">{t.sheetTitle}</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          {t.sheetSub(g.title)}
        </Text>
        <Text variant="meta" tone="text3" className="mt-4">
          {t.category}
        </Text>
        <View className="-mx-4">
          <Chips items={routineCategories} value={category} onChange={setCategory} />
        </View>
        <Text variant="meta" tone="text3" className="mt-2">
          {t.firstCycle}
        </Text>
        <View className="-mx-4">
          <Chips
            items={CYCLE_DAYS.map((d) => [String(d), cycleLabel(d)] as const)}
            value={String(cycle)}
            onChange={(v) => setCycle(Number(v))}
          />
        </View>
        <Note className="mt-3">{t.cycleNote}</Note>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setSheet(false)}>
              {t.cancel}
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
                      showToast(t.addedTask);
                    },
                    onError: () => showToast(t.addTaskFailed),
                  },
                )
              }>
              {t.add}
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
