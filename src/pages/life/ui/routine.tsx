import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BasisTag, events, useStore } from '@/entities/demo';
import {
  cycleLabel,
  dueLabel,
  isCompletedToday,
  isToday,
  useRoutineActions,
  useRoutines,
  type Routine as RoutineItem,
  type RoutineCategory,
} from '@/entities/routine';
import { cn } from '@/shared/lib/cn';
import {
  Banner,
  Cta,
  ErrorState,
  Icon,
  Illust,
  ListCard,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Tile,
  TileGrid,
  type IllustName,
} from '@/shared/ui';

import { EventRow, useLast } from './event-row';

const AREA_ART: Record<RoutineCategory, IllustName> = {
  LAUNDRY: 'shirt',
  CLEANING: 'spray',
  RECYCLING: 'basket',
  OTHER: 'list',
};

/** 생활 > 루틴. 집안일/캘린더 칩은 페이지 header에 있다 */
export function Routine({ view }: { view: 'chores' | 'cal' }) {
  const s = useStore();
  const routines = useRoutines();
  const { complete, postpone, remove } = useRoutineActions();
  const [act, setAct] = useState<RoutineItem | null>(null);
  const [del, setDel] = useState<RoutineItem | null>(null);
  const onError = () => s.showToast('잠깐 문제가 생겼어요. 다시 시도해 주세요');
  const list = routines.data ?? [];
  const guessed = list.filter((c) => c.source === 'ESTIMATED').length;
  const actShown = useLast(act);
  const delShown = useLast(del);
  return (
    <>
      {view === 'chores' ? (
        <View>
          {guessed > 0 && (
            <Banner
              icon="sparkleFill"
              title={`짐작한 날짜 ${guessed}개가 있어요`}
              sub="날짜가 맞는지 알려주세요"
              onPress={() => router.push('/my/patterns')}
            />
          )}
          <View className="mt-3">
            {routines.isPending ? (
              <Skeleton variant="list" />
            ) : routines.isError ? (
              <ErrorState onRetry={() => routines.refetch()} />
            ) : (
              <TileGrid>
                {list.map((c) => {
                  const done = isCompletedToday(c);
                  return (
                    <Tile
                      key={c.id}
                      art={<Illust name={AREA_ART[c.category]} size={80} />}
                      label={cycleLabel(c.cycleDays)}
                      title={c.name}
                      date={
                        done
                          ? '완료했어요'
                          : isToday(c.nextDueAt)
                            ? '오늘 할 차례'
                            : `다음 · ${dueLabel(c.nextDueAt)}`
                      }
                      badge={
                        done ? (
                          <View className="rounded-tag bg-accent px-1.5 py-0.5">
                            <Text variant="tiny" weight="semibold" tone="onAccent">
                              완료
                            </Text>
                          </View>
                        ) : c.source === 'ESTIMATED' ? (
                          <BasisTag basis="estimated" />
                        ) : undefined
                      }
                      dim={done}
                      onPress={() => {
                        if (done) return;
                        complete.mutate(c.id, {
                          onSuccess: () =>
                            s.showToast(`${c.name} 완료 · 다음 차례를 다시 계산했어요`),
                          onError,
                        });
                      }}
                      moreLabel={`${c.name} 더보기`}
                      onMore={() => setAct(c)}
                    />
                  );
                })}
              </TileGrid>
            )}
          </View>
          <View className="mt-3 gap-3">
            <Banner
              icon="plus"
              title="루틴 추가하기"
              sub="반복되는 일을 알려주면 차례에 먼저 알려줘요"
              onPress={() => router.push('/routine/new')}
            />
            <Banner
              icon="pouch"
              title="세제 · 종량제 봉투를 담아뒀어요"
              sub="장보기 목록 보기"
              onPress={() => router.push('/shopping')}
            />
          </View>
        </View>
      ) : (
        <CalendarView />
      )}
      <Sheet visible={!!act} onClose={() => setAct(null)}>
        {actShown && (
          <>
            <Text variant="meta" tone="text3">
              {cycleLabel(actShown.cycleDays)}
            </Text>
            <Text variant="head" className="mt-1">
              {actShown.name}
            </Text>
            <View className="mt-5 gap-2">
              <Cta
                onPress={() => {
                  const c = actShown;
                  complete.mutate(c.id, {
                    onSuccess: () => s.showToast(`${c.name} 완료 · 다음 차례를 다시 계산했어요`),
                    onError,
                  });
                  setAct(null);
                }}>
                지금 했어요
              </Cta>
              <Cta
                tone="fill"
                icon="clock"
                onPress={() => {
                  const c = actShown;
                  postpone.mutate(
                    { id: c.id, days: 1 },
                    { onSuccess: () => s.showToast(`${c.name}을 내일로 미뤘어요`), onError },
                  );
                  setAct(null);
                }}>
                내일로 미루기
              </Cta>
              <Cta
                tone="danger"
                icon="trash"
                onPress={() => {
                  setDel(actShown);
                  setAct(null);
                }}>
                루틴 지우기
              </Cta>
            </View>
          </>
        )}
      </Sheet>
      <Sheet visible={!!del} onClose={() => setDel(null)}>
        {delShown && (
          <>
            <Text variant="head">{`'${delShown.name}' 루틴을 지울까요?`}</Text>
            <Text variant="sub" tone="text2" className="mt-1.5">
              더 이상 차례를 알려주지 않아요. 지금까지의 완료 기록은 생활 패턴 짐작에 남아요.
            </Text>
            <View className="mt-6 flex-row gap-2">
              <View className="flex-1">
                <Cta tone="fill" onPress={() => setDel(null)}>
                  취소
                </Cta>
              </View>
              <View className="flex-1">
                <Cta
                  tone="danger"
                  onPress={() => {
                    remove.mutate(delShown.id, {
                      onSuccess: () => s.showToast('루틴을 지웠어요'),
                      onError,
                    });
                    setDel(null);
                  }}>
                  지우기
                </Cta>
              </View>
            </View>
          </>
        )}
      </Sheet>
    </>
  );
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const choreDays: Record<number, string[]> = {
  4: ['분리수거', '빨래'],
  5: ['화장실 청소', '수건 교체'],
  6: ['화분 물 주기'],
  7: ['냉장고 정리'],
  8: ['분리수거'],
  10: ['이불 빨래'],
  11: ['분리수거', '빨래'],
};
const CELLS = [null, null, ...Array.from({ length: 31 }, (_, i) => i + 1)];

function CalendarView() {
  const s = useStore();
  const [sel, setSel] = useState(4);
  const all = [...(s.calendarLinked ? events : []), ...s.myEvents];
  const dayEvents = all.filter((e) => e.day === sel).sort((a, b) => a.time.localeCompare(b.time));
  const dayChores = choreDays[sel] ?? [];
  return (
    <View>
      <View className="rounded-card bg-card px-3 pb-3 pt-5">
        <Text variant="head" className="px-2">
          2026년 12월
        </Text>
        <View className="mt-4 flex-row">
          {WEEK.map((w) => (
            <Text key={w} variant="meta" tone="text3" className="flex-1 pb-2 text-center">
              {w}
            </Text>
          ))}
        </View>
        <View className="flex-row flex-wrap gap-y-1">
          {CELLS.map((d, i) => (
            <View key={d === null ? 'x' + i : d} className="w-[14.2857%] items-center">
              {d !== null && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel === d }}
                  onPress={() => setSel(d)}
                  className={cn(
                    'h-11 w-10 items-center justify-center rounded-inset',
                    sel === d && 'bg-toast',
                  )}>
                  <Text
                    weight={sel === d || d === 4 ? 'semibold' : undefined}
                    tone={
                      sel === d ? 'onAccent' : d < 4 ? 'textOff' : d === 4 ? 'accent' : 'text1'
                    }>
                    {d}
                  </Text>
                  <View
                    className={cn(
                      'mt-0.5 size-1 rounded-chip',
                      all.some((e) => e.day === d) || choreDays[d]
                        ? sel === d
                          ? 'bg-on-accent'
                          : 'bg-text-off'
                        : 'bg-transparent',
                    )}
                  />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </View>
      <SectionTitle
        action={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => router.push({ pathname: '/event/new', params: { day: String(sel) } })}
            className="flex-row items-center gap-1 active:opacity-60">
            <Icon name="plus" size={14} className="text-text-3" />
            <Text variant="sub" tone="text3">
              일정 넣기
            </Text>
          </Pressable>
        }>
        12월 {sel}일
      </SectionTitle>
      {dayEvents.length + dayChores.length === 0 ? (
        <View className="rounded-card bg-card py-10">
          <Text variant="sub" tone="text3" className="text-center">
            비어 있는 날이에요
          </Text>
        </View>
      ) : (
        <ListCard>
          {dayEvents.map((e) => (
            <EventRow key={e.id} e={e} />
          ))}
          {dayChores.map((c) => (
            <View key={c} className="flex-row gap-4 px-5 py-4">
              <Text variant="sub" weight="medium" tone="text3" className="w-11 shrink-0">
                할 일
              </Text>
              <Text weight="medium">{c}</Text>
            </View>
          ))}
        </ListCard>
      )}
    </View>
  );
}
