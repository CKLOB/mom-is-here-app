import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import {
  BasisTag,
  briefings,
  dadInterview,
  events,
  styles,
  TODAY_LABEL,
  useStore,
  weather,
} from '@/entities/demo';
import { useShoppingItems } from '@/entities/shopping';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import {
  Avatar,
  Banner,
  Check,
  Cta,
  Field,
  Hero,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Pill,
  SectionTitle,
  Sheet,
  Text,
  Tile,
  TileGrid,
} from '@/shared/ui';

import { EventRow, useLast } from './event-row';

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
  const [menu, setMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const editingId = useLast(editing);
  const calendar = usePermission('calendar');
  const shopping = useShoppingItems();
  const list = briefings.filter((b) => !s.dismissedBriefings.includes(b.id));
  const left = list.filter((b) => !s.doneBriefings.includes(b.id)).length;
  const today = [...(s.calendarLinked ? events : []), ...s.myEvents]
    .filter((e) => e.day === 4)
    .sort((a, b) => a.time.localeCompare(b.time));
  const shopLeft = (shopping.data ?? []).filter((i) => !i.checked).length;

  return (
    <>
      <View className="gap-3">
        <Banner
          icon="sendFill"
          title="아빠 AI 인터뷰가 멈춰 있어요"
          sub={`${s.interviewDone}/${dadInterview.total} 답함 · 이어하기 알림을 보내보세요`}
          onPress={() => router.push('/family/clone')}
        />
        <Hero
          date={TODAY_LABEL}
          title={'오후 3시부터 비가 와요\n우산 챙기고 분리수거도 잊지 마'}
          art={<Illust name="umbrella" size={112} glow />}
          cta={left ? `오늘 할 일 ${left}개 확인하기` : '오늘 할 일을 다 했어요'}
          onCta={onScrollToList}>
          <View className="flex-row justify-between rounded-inset bg-inset px-4 py-3">
            {weather.hourly.map((h) => (
              <View key={h.t} className="items-center">
                <Text variant="meta" tone="text3">
                  {h.t}
                </Text>
                <Text weight="semibold" className="mt-0.5">
                  {h.temp}°
                </Text>
                <Text
                  variant="meta"
                  weight={h.rain >= 50 ? 'semibold' : undefined}
                  tone={h.rain >= 50 ? 'accent' : 'textOff'}>
                  {h.rain}%
                </Text>
              </View>
            ))}
          </View>
        </Hero>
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
      <ListCard>
        {list.map((b, i) => {
          const done = s.doneBriefings.includes(b.id);
          const edit = s.briefEdits[b.id];
          return (
            <View
              key={b.id}
              className={cn(
                'px-5 py-4',
                // ds-ok: 리스트 행 구분선
                i > 0 && 'border-t border-divider',
              )}>
              <View className="flex-row items-start gap-3.5">
                <Check on={done} onPress={() => s.doneBriefing(b.id)} label={`${b.title} 완료`} />
                <View className={cn('min-w-0 flex-1', done && 'opacity-40')}>
                  <Text weight="medium" className={cn(done && 'line-through')}>
                    {edit?.title ?? b.title}
                  </Text>
                  <Text variant="sub" tone="text2" className="mt-0.5">
                    {edit ? `${edit.when} · 내가 고침` : b.reason}
                  </Text>
                  <View className="mt-2">
                    <BasisTag basis={edit ? 'observed' : b.basis} />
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
                      icon="clock"
                      onPress={() => {
                        s.showToast('내일로 미뤘어요');
                        setMenu(null);
                      }}>
                      내일로
                    </MiniBtn>
                    <MiniBtn
                      icon="close"
                      onPress={() => {
                        s.dismissBriefing(b.id);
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
          <Text>{NAGS[s.style]}</Text>
        </View>
        <View className="mt-3 flex-row gap-2">
          <View className="flex-1">
            <MiniBtn icon="clock" onPress={() => s.showToast('1시간 뒤에 다시 알려줄게요')}>
              1시간 뒤에
            </MiniBtn>
          </View>
          <View className="flex-1">
            <MiniBtn icon="moon" onPress={() => s.showToast('오늘은 이 알림을 끌게요')}>
              오늘 그만
            </MiniBtn>
          </View>
        </View>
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
              직접 넣은 일정으로 준비물을 챙겨요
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
      {today.length === 0 ? (
        <View className="rounded-card bg-card py-8">
          <Text variant="sub" tone="text3" className="text-center">
            오늘은 일정이 없어요
          </Text>
        </View>
      ) : (
        <ListCard>
          {today.map((e, i) => (
            <EventRow key={e.id} e={e} divider={i > 0} />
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
        {editingId && (
          <BriefEditBody key={editingId} id={editingId} onClose={() => setEditing(null)} />
        )}
      </Sheet>
      {calendar.sheet}
    </>
  );
}

const WHENS = ['오전', '오후', '저녁', '오늘 안에'];

/** 브리핑 고치기 (LIV-02 수락·수정·제외 중 '수정') */
function BriefEditBody({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore();
  const b = briefings.find((x) => x.id === id)!;
  const cur = s.briefEdits[id];
  const [title, setTitle] = useState(cur?.title ?? b.title);
  const [when, setWhen] = useState(cur?.when ?? '오늘 안에');
  return (
    <>
      <Text variant="meta" tone="text3">
        엄빠가 짐작한 이유 · {b.reason}
      </Text>
      <Text variant="head" className="mt-1">
        할 일 고치기
      </Text>
      <View className="mt-4">
        <Field value={title} onChangeText={setTitle} placeholder="할 일 이름" />
      </View>
      <Text variant="meta" tone="text3" className="mt-4">
        언제 할까요?
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {WHENS.map((w) => (
          <Pill key={w} size="md" on={when === w} onPress={() => setWhen(w)}>
            {w}
          </Pill>
        ))}
      </View>
      <Text variant="meta" tone="text3" className="mt-3">
        고친 내용은 다음 추천에도 반영돼요.
      </Text>
      <Cta
        className="mt-5"
        disabled={!title.trim()}
        onPress={() => {
          s.editBriefing(id, title.trim(), when);
          s.showToast('고쳤어요');
          onClose();
        }}>
        저장
      </Cta>
    </>
  );
}
