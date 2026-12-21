import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useBriefingActions, useTodayBriefing, type BriefingItem } from '@/entities/briefing';
import { useToday } from '@/entities/calendar';
import { parentName, useClones } from '@/entities/clone';
import { BasisTag, styles, useStore, type CalEvent } from '@/entities/demo';
import {
  minutesUntilMidnight,
  useNotificationSetting,
  useSnoozeNotifications,
} from '@/entities/notification';
import { useShoppingItems } from '@/entities/shopping';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import { todayLabel } from '@/shared/lib/today-label';
import {
  Avatar,
  Banner,
  Check,
  Cta,
  EmptyState,
  ErrorState,
  Field,
  Hero,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Tile,
  TileGrid,
} from '@/shared/ui';

import { EventRow, useConfirmDeleteEvent, useLast } from './event-row';

const hm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const NAGS: Record<string, string> = {
  gentle: '분리수거 오늘이야. 저녁 약속 가기 전에 내놓고 가면 마음 편할 거야.',
  careful:
    '오늘 할 일 4개 중 2개가 우선이야. 분리수거는 19시 약속 전에, 우산은 현관에 미리 꺼내 두자.',
  cheerful: '분리수거 봉투가 오늘 외출하고 싶대. 약속 가기 전에 같이 데리고 나가줘!',
  practical: '오늘 분리수거 배출일. 18시 전 처리.',
};

type Props = {
  /** '오늘 할 일' 목록 위치(스크롤 본문 기준 y)를 알려준다 */
  onListLayout: (y: number) => void;
  /** 히어로 CTA: 목록으로 스크롤 */
  onScrollToList: () => void;
};

/** 생활 > 오늘. 스크롤 본문의 직접 자식으로 그려 목록 위치를 바로 잴 수 있게 Fragment를 돌려준다 */
export function Today({ onListLayout, onScrollToList }: Props) {
  const s = useStore();
  const [menu, setMenu] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const editingId = useLast(editing);
  const calendar = usePermission('calendar');
  const shopping = useShoppingItems();
  const briefing = useTodayBriefing();
  const editingItem = (briefing.data ?? []).find((b) => b.id === editingId);
  const { accept, exclude } = useBriefingActions();
  const snapshot = useToday();
  const confirmDelete = useConfirmDeleteEvent();
  const weather = snapshot.data?.weather;
  const list = (briefing.data ?? []).filter((b) => b.status !== 'EXCLUDED');
  const isDone = (b: BriefingItem) => b.status === 'ACCEPTED';
  const left = list.filter((b) => !isDone(b)).length;
  const failed = () => s.showToast('저장하지 못했어요. 다시 시도해 주세요');
  const today: CalEvent[] = (snapshot.data?.events ?? [])
    .map((e) => ({ id: String(e.id), time: hm(e.startAt), title: e.title, manual: !e.externalId }))
    .sort((a, b) => a.time.localeCompare(b.time));
  const shopLeft = (shopping.data ?? []).filter((i) => !i.checked).length;
  // 자녀가 요청한 클론 중 부모의 동의·인터뷰를 기다리는 것. 인터뷰 진행도는 부모만 볼 수 있다
  const waitingClone = (useClones().data ?? []).find(
    (c) => c.status === 'INVITED' || c.status === 'CONSENTED' || c.status === 'INTERVIEWING',
  );
  const snooze = useSnoozeNotifications();
  // 미루기 중이면 한마디 카드가 쉬는 상태로 바뀐다
  const snoozeUntil = useNotificationSetting().data?.snoozeUntil;
  const [now, setNow] = useState(() => Date.now());
  const [resumed, setResumed] = useState<string | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const snoozedUntil =
    snoozeUntil && snoozeUntil !== resumed && new Date(snoozeUntil).getTime() > now
      ? new Date(snoozeUntil)
      : null;
  // 서버는 알림 하나가 아니라 잔소리 전체를 정한 시각까지 멈춘다
  const pause = (minutes: number, done: string) =>
    snooze.mutate(minutes, {
      onSuccess: (setting) => {
        setNow(Date.now());
        // 서버에 미루기를 취소하는 API가 없어 1분만 미루고, 그 값은 쉬는 중으로 치지 않는다
        setResumed(minutes === 1 ? (setting.snoozeUntil ?? null) : null);
        s.showToast(done);
      },
      onError: failed,
    });

  return (
    <>
      <View className="gap-3">
        {waitingClone && (
          <Banner
            icon="sendFill"
            title={
              waitingClone.status === 'INVITED'
                ? `${parentName(waitingClone.parentLabel)}가 아직 동의하지 않았어요`
                : `${parentName(waitingClone.parentLabel)} AI 인터뷰가 진행 중이에요`
            }
            sub="클론 진행 상황 보기"
            onPress={() => router.push('/family/clone')}
          />
        )}
        <Hero
          date={todayLabel()}
          title={
            weather
              ? `오늘은 ${weather.summary}, ${Math.round(weather.temperatureCelsius)}°\n할 일을 챙겨볼게요`
              : '오늘 할 일을\n같이 챙겨볼게요'
          }
          art={<Illust name={weather ? 'umbrella' : 'calendar'} size={112} glow />}
          cta={
            left || list.length === 0 ? `오늘 할 일 ${left}개 확인하기` : '오늘 할 일을 다 했어요'
          }
          onCta={onScrollToList}
        />
      </View>

      <View onLayout={(e) => onListLayout(e.nativeEvent.layout.y)} />
      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            {list.length - left}/{list.length}
          </Text>
        }>
        오늘 할 일
      </SectionTitle>
      {briefing.isPending ? (
        <Skeleton variant="list" />
      ) : briefing.isError ? (
        <ErrorState onRetry={() => briefing.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          art="calendar"
          title="오늘 할 일이 없어요"
          sub="루틴이나 일정이 생기면 여기에 모여요"
        />
      ) : (
        <ListCard>
          {list.map((b, i) => {
            const done = isDone(b);
            const edited = b.status === 'MODIFIED' && !!b.note;
            return (
              <View
                key={b.id}
                className={cn(
                  'px-5 py-4',
                  // ds-ok: 리스트 행 구분선
                  i > 0 && 'border-t border-divider',
                )}>
                <View className="flex-row items-start gap-3.5">
                  <Check
                    on={done}
                    onPress={() => {
                      // 서버에는 '했어요'를 되돌리는 방법이 없어서 한 번 하면 그대로 둔다
                      if (!done) accept.mutate(b.id, { onError: failed });
                    }}
                    label={`${b.title} 완료`}
                  />
                  <View className={cn('min-w-0 flex-1', done && 'opacity-40')}>
                    <Text weight="medium" className={cn(done && 'line-through')}>
                      {b.title}
                    </Text>
                    <Text variant="sub" tone="text2" className="mt-0.5">
                      {edited ? `${b.note} · 내가 고침` : b.reason}
                    </Text>
                    <View className="mt-2">
                      <BasisTag
                        basis={b.sourceType === 'AI' && !edited ? 'estimated' : 'observed'}
                      />
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="더보기"
                    onPress={() => setMenu(menu === b.id ? null : b.id)}
                    hitSlop={6}
                    className="-mr-2 -mt-1 size-9 items-center justify-center active:opacity-60">
                    <Icon name="moreHorizontal" size={20} className="text-text-off" />
                  </Pressable>
                </View>
                {menu === b.id && (
                  <Animated.View entering={FadeIn.duration(200)}>
                    <View className="mt-3 flex-row flex-wrap gap-2 pl-[38px]">
                      <MiniBtn
                        icon="pencil"
                        onPress={() => {
                          setEditing(b.id);
                          setMenu(null);
                        }}>
                        고치기
                      </MiniBtn>
                      <MiniBtn
                        icon="close"
                        onPress={() => {
                          exclude.mutate(b.id, { onError: failed });
                          setMenu(null);
                        }}>
                        오늘은 빼기
                      </MiniBtn>
                    </View>
                  </Animated.View>
                )}
              </View>
            );
          })}
        </ListCard>
      )}

      <SectionTitle>엄빠 한마디</SectionTitle>
      <View className="rounded-card bg-card p-5">
        <View className="flex-row items-center gap-3">
          <Avatar name="엄빠" ai size={36} />
          <View>
            <Text weight="medium">엄빠 AI</Text>
            <Text variant="meta" tone="text3">
              {styles.find((x) => x.id === s.style)?.name} · AI가 쓴 말이에요
            </Text>
          </View>
        </View>
        <View className="mt-4 rounded-inset bg-inset px-4 py-3.5">
          <Text>
            {snoozedUntil ? `${hm(snoozedUntil.toISOString())}까지 잔소리를 쉴게요` : NAGS[s.style]}
          </Text>
        </View>
        {snoozedUntil ? (
          <View className="mt-3">
            <MiniBtn icon="clock" onPress={() => pause(1, '다시 알려줄게요')}>
              다시 받을래요
            </MiniBtn>
          </View>
        ) : (
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <MiniBtn icon="clock" onPress={() => pause(60, '1시간 뒤에 다시 알려줄게요')}>
                1시간 뒤에
              </MiniBtn>
            </View>
            <View className="flex-1">
              <MiniBtn
                icon="moon"
                onPress={() => pause(minutesUntilMidnight(), '오늘은 잔소리를 그만할게요')}>
                오늘 그만
              </MiniBtn>
            </View>
          </View>
        )}
      </View>

      <SectionTitle
        action={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => router.push('/event/new')}
            className="flex-row items-center gap-1 active:opacity-60">
            <Icon name="plus" size={14} className="text-text-3" />
            <Text variant="sub" tone="text3">
              일정 넣기
            </Text>
          </Pressable>
        }>
        오늘 일정
      </SectionTitle>
      {!s.calendarLinked && (
        <View className="mb-3 flex-row items-center gap-4 rounded-card bg-card px-5 py-4">
          <Illust name="calendar" size={48} />
          <View className="min-w-0 flex-1">
            <Text weight="medium">캘린더 연동이 꺼져 있어요</Text>
            <Text variant="sub" tone="text2">
              연결하면 오늘 일정과 준비물을 챙겨요
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              calendar.request(
                () => {
                  s.set({ calendarLinked: true });
                  s.showToast('캘린더를 연결했어요');
                },
                () => router.push('/event/new'),
              )
            }
            className="h-9 shrink-0 items-center justify-center rounded-chip bg-accent-soft px-3.5 active:opacity-70">
            <Text variant="sub" weight="semibold" tone="accentInk">
              연결
            </Text>
          </Pressable>
        </View>
      )}
      {snapshot.isPending ? (
        <Skeleton variant="list" />
      ) : snapshot.isError ? (
        <ErrorState onRetry={() => snapshot.refetch()} />
      ) : today.length === 0 ? (
        <View className="rounded-card bg-card py-8">
          <Text variant="sub" tone="text3" className="text-center">
            오늘은 일정이 없어요
          </Text>
        </View>
      ) : (
        <ListCard>
          {today.map((e, i) => (
            <EventRow
              key={e.id}
              e={e}
              divider={i > 0}
              onDelete={e.manual ? () => confirmDelete(e) : undefined}
            />
          ))}
        </ListCard>
      )}

      <SectionTitle>챙겨둔 것</SectionTitle>
      <TileGrid>
        <Tile
          art={<Illust name="basket" size={84} />}
          label="장보기"
          title={`${shopLeft}개 남았어요`}
          date="김치찌개 재료 3개"
          onPress={() => router.push('/shopping')}
        />
        <Tile
          art={<Illust name="letter" size={84} />}
          label="From."
          title="엄마 · 무생채 질문에 답장"
          date="2026.12.02"
          onPress={() => router.push('/family')}
        />
      </TileGrid>
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        {editingItem && (
          <BriefEditBody key={editingItem.id} item={editingItem} onClose={() => setEditing(null)} />
        )}
      </Sheet>
      {calendar.sheet}
    </>
  );
}

/** 브리핑 고치기: 서버에는 메모만 남길 수 있어서 메모를 적는다 */
function BriefEditBody({ item, onClose }: { item: BriefingItem; onClose: () => void }) {
  const s = useStore();
  const { modify } = useBriefingActions();
  const [note, setNote] = useState(item.note ?? '');
  return (
    <>
      <Text variant="meta" tone="text3">
        엄빠가 짐작한 이유 · {item.reason}
      </Text>
      <Text variant="head" className="mt-1">
        {item.title}
      </Text>
      <View className="mt-4">
        <Field label="메모" value={note} onChangeText={setNote} placeholder="예: 저녁 먹고 할래" />
      </View>
      <Text variant="meta" tone="text3" className="mt-3">
        고친 내용은 다음 추천에도 반영돼요.
      </Text>
      <Cta
        className="mt-5"
        disabled={!note.trim()}
        onPress={() => {
          modify.mutate(
            { id: item.id, note: note.trim() },
            { onError: () => s.showToast('저장하지 못했어요. 다시 시도해 주세요') },
          );
          s.showToast('고쳤어요');
          onClose();
        }}>
        저장
      </Cta>
    </>
  );
}
