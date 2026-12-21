import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { StateGate, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useGuide } from '@/entities/guide';
import { useMyProfile } from '@/entities/member';
import { KNOWLEDGE_LABEL, useKnowledgeDocs, type KnowledgeCategory } from '@/entities/knowledge';
import { toMyTipView, useDeleteTip, useMyTips, useReportTip, useTipSave } from '@/entities/tip';
import { useFamilyRecipeList, useTipFeed } from '@/features/knowledge';
import { cn } from '@/shared/lib/cn';
import { dateLabel } from '@/shared/lib/date-label';
import { useTheme } from '@/shared/lib/theme';
import {
  Banner,
  Chips,
  ErrorState,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Row,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
  Tile,
  TileGrid,
  TopTabs,
  type IllustName,
} from '@/shared/ui';

const CAT_ART: Record<KnowledgeCategory, IllustName> = {
  COOKING: 'pot',
  LAUNDRY: 'shirt',
  CLEANING: 'spray',
  HOUSING: 'house',
  GROCERY: 'basket',
};
const CATS = [
  ['all', '전체'],
  ['COOKING', '요리'],
  ['LAUNDRY', '세탁'],
  ['CLEANING', '청소'],
  ['HOUSING', '주거'],
  ['GROCERY', '장보기'],
] as const;
const TABS = [
  ['guide', '생활 가이드'],
  ['recipe', '레시피'],
  ['tips', '노하우 공유'],
] as const;
type Tab = (typeof TABS)[number][0];

/** 내가 받은 맞춤 가이드 한 줄. 서버에서 제목과 진행(체크한 수)을 가져온다 */
function MyGuideRow({ id }: { id: number }) {
  const g = useGuide(id);
  if (!g.data) return null;
  const all = [...g.data.supplies, ...g.data.steps, ...g.data.checklist];
  const done = all.filter((i) => i.checked).length;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/knowhow/my-guide/[id]', params: { id: String(id) } })
      }
      className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4 active:opacity-70">
      <View className="min-w-0 flex-1">
        <Text weight="medium" numberOfLines={1}>
          {g.data.title}
        </Text>
        <Text variant="sub" tone="text3">
          {done}/{all.length} 완료
        </Text>
      </View>
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}

export function KnowhowPage() {
  const params = useLocalSearchParams<{ tab?: string; mine?: string }>();
  const tab: Tab = params.tab === 'recipe' || params.tab === 'tips' ? params.tab : 'guide';
  const [cat, setCat] = useState<(typeof CATS)[number][0]>('all');
  const [tcat, setTcat] = useState<'all' | 'saved' | 'mine'>(() => (params.mine ? 'mine' : 'all'));
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const showToast = useStore((s) => s.showToast);
  // 글자를 칠 때마다 서버에 묻지 않도록 멈춘 뒤에 검색한다
  const [keyword, setKeyword] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setKeyword(q), 300);
    return () => clearTimeout(id);
  }, [q]);
  const feed = useTipFeed(keyword, tcat === 'saved');
  const familyList = useFamilyRecipeList();
  const tipSave = useTipSave();
  const report = useReportTip();
  const familyRecipes = familyList.recipes;
  const pendingRecipes = familyList.pending;
  const myId = useMyProfile().data?.id;
  const { approve, reject } = useFamilyRecipeActions();
  const myTipsQuery = useMyTips();
  const deleteTip = useDeleteTip();
  const myTips = (myTipsQuery.data ?? []).map(toMyTipView);
  const { type, font, colors } = useTheme();

  const myGuideIds = useStore((s) => s.myGuideIds);
  const guideDocs = useKnowledgeDocs(cat === 'all' ? undefined : cat, keyword);
  const gl = guideDocs.data ?? [];
  const rl = familyRecipes.filter((r) => r.title.includes(q));
  const tl = feed.tips;
  const ml = myTips.filter((t) => (t.title + t.body).includes(q));
  const confirmDelete = (id: number) =>
    Alert.alert('팁을 삭제할까요?', '저장한 사람의 목록에서도 사라져요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () =>
          deleteTip.mutate(id, {
            onSuccess: () => showToast('팁을 삭제했어요'),
            onError: () => showToast('삭제하지 못했어요. 다시 시도해 주세요'),
          }),
      },
    ]);

  const header = (
    <>
      <MainHeader
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="검색"
            onPress={() => {
              setSearching(!searching);
              setQ('');
            }}
            hitSlop={6}
            className="size-10 items-center justify-center active:opacity-70">
            <Icon name={searching ? 'close' : 'search'} size={24} className="text-text-off" />
          </Pressable>
        }
      />
      {searching && (
        <Animated.View entering={FadeIn}>
          <View className="px-4 pb-3">
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              placeholder="곰팡이, 분리수거, 김치찌개…"
              placeholderTextColor={colors.textOff}
              accessibilityLabel="검색"
              className="h-12 w-full rounded-cta bg-card px-4 py-0 text-text-1"
              style={[
                { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                font('medium'),
              ]}
            />
          </View>
        </Animated.View>
      )}
      <TopTabs
        items={TABS}
        value={tab}
        onChange={(k) => router.setParams({ tab: k === 'guide' ? undefined : k })}
      />
      {tab === 'guide' && <Chips items={CATS} value={cat} onChange={setCat} />}
      {tab === 'tips' && (
        <Chips
          items={[
            ['all', '전체'],
            ['saved', '저장한 팁'],
            ['mine', `내가 쓴 팁 ${myTips.length}`],
          ]}
          value={tcat}
          onChange={setTcat}
        />
      )}
    </>
  );

  return (
    // 탭 바로 아래 간격은 16px로 통일한다. 칩이 있는 탭은 칩 줄(위아래 16px)이 그 간격을 이미 만든다
    <Screen header={header} contentClassName={tab === 'recipe' ? 'pt-4' : undefined}>
      <StateGate skeleton="tiles" className="">
        {tab === 'guide' && (
          <View className="mb-3 gap-2.5">
            <Banner
              icon="write"
              title="내 상황에 맞는 가이드 받기"
              sub="궁금한 걸 적으면 준비물과 단계를 만들어요"
              onPress={() => router.push('/knowhow/ask')}
            />
            {myGuideIds.slice(0, 5).map((id) => (
              <MyGuideRow key={id} id={id} />
            ))}
          </View>
        )}
        {tab === 'guide' &&
          (guideDocs.isPending ? (
            <Skeleton variant="tiles" />
          ) : guideDocs.isError ? (
            <ErrorState onRetry={() => guideDocs.refetch()} />
          ) : gl.length === 0 ? (
            <Empty />
          ) : (
            <TileGrid>
              {gl.map((g) => (
                <Tile
                  key={g.id}
                  art={<Illust name={CAT_ART[g.category]} size={80} />}
                  label={KNOWLEDGE_LABEL[g.category]}
                  title={g.title}
                  date={g.sourceName}
                  onPress={() => router.push(`/knowhow/guide/${g.id}`)}
                />
              ))}
            </TileGrid>
          ))}

        {tab === 'recipe' && (
          <View className="mb-3 gap-2.5">
            <Banner
              icon="write"
              title="우리 집 레시피 적기"
              sub="가족이 확인하면 가족 레시피에 올라와요"
              onPress={() => router.push('/knowhow/recipe-write')}
            />
            <Banner
              icon="sparkleFill"
              title="가진 재료로 요리 추천받기"
              sub="가족 레시피를 먼저, 없으면 AI가 제안해요"
              onPress={() => router.push('/knowhow/recommend')}
            />
          </View>
        )}
        {tab === 'recipe' && pendingRecipes.length > 0 && (
          <View className="mb-3">
            <SectionTitle>승인을 기다리는 레시피</SectionTitle>
            <ListCard>
              {pendingRecipes.map((r, i) => {
                const mine = r.authorMemberId === myId;
                const fail = () => showToast('처리하지 못했어요. 다시 시도해 주세요');
                return (
                  <Row
                    key={r.id}
                    divider={i > 0}
                    title={r.title}
                    sub={mine ? '가족이 확인하면 올라와요' : '승인하면 가족 레시피에 올라가요'}
                    right={
                      mine ? (
                        <Text variant="sub" weight="medium" tone="text3">
                          대기 중
                        </Text>
                      ) : (
                        <View className="flex-row gap-2">
                          <MiniBtn onPress={() => reject.mutate(r.id, { onError: fail })}>
                            거절
                          </MiniBtn>
                          <MiniBtn
                            onPress={() =>
                              approve.mutate(r.id, {
                                onSuccess: () => showToast('승인했어요'),
                                onError: fail,
                              })
                            }>
                            승인
                          </MiniBtn>
                        </View>
                      )
                    }
                  />
                );
              })}
            </ListCard>
          </View>
        )}
        {tab === 'recipe' &&
          (rl.length === 0 ? (
            <Empty />
          ) : (
            <TileGrid>
              {rl.map((r) => {
                const need = r.ingredients.filter((i) => !i.have).length;
                return (
                  <Tile
                    key={r.id}
                    art={<Illust name="pot" size={80} />}
                    label={`From. ${r.by}`}
                    title={r.title}
                    date={`${r.minutes ? `${r.minutes}분 · ` : ''}살 것 ${need}개`}
                    onPress={() => router.push(`/knowhow/recipe/${r.id}`)}
                  />
                );
              })}
            </TileGrid>
          ))}

        {tab === 'tips' && (
          <View className="gap-2.5">
            <Banner
              icon="write"
              title="내 생활 팁 공유하기"
              sub="운영자가 확인하면 모두에게 보여요"
              onPress={() => router.push('/knowhow/write')}
            />
            {tcat === 'mine' &&
              ml.map((t) => (
                <View key={t.id} className="rounded-card bg-card px-5 pb-4 pt-5">
                  <View className="flex-row items-center gap-1.5">
                    <Text variant="meta" tone="text3">
                      {t.category}
                    </Text>
                    <Text variant="meta" tone="text3">
                      ·
                    </Text>
                    <Text variant="meta" tone="text3">
                      {dateLabel(t.createdAt)}
                    </Text>
                    <View
                      className={cn(
                        'ml-auto rounded-tag px-1.5 py-0.5',
                        t.status === 'posted'
                          ? 'bg-fill'
                          : t.status === 'review'
                            ? 'border border-accent-line' // ds-ok: 상태 태그 외곽선 (검토 중)
                            : 'border border-hairline', // ds-ok: 상태 태그 외곽선 (숨김)
                      )}>
                      <Text
                        variant="tiny"
                        weight="medium"
                        tone={
                          t.status === 'posted'
                            ? 'text2'
                            : t.status === 'review'
                              ? 'accentInk'
                              : 'danger'
                        }>
                        {t.status === 'posted'
                          ? '게시됨'
                          : t.status === 'review'
                            ? '검토 중'
                            : '숨김'}
                      </Text>
                    </View>
                  </View>
                  <Text
                    weight="semibold"
                    tone={t.status === 'hidden' ? 'text3' : 'text1'}
                    className="mt-2.5">
                    {t.title}
                  </Text>
                  <Text variant="sub" tone="text2" className="mt-1">
                    {t.body}
                  </Text>
                  {t.status === 'review' && (
                    <>
                      <Text variant="meta" tone="text3" className="mt-3">
                        운영자가 확인하고 있어요. 보통 하루 안에 끝나요. 그동안은 나만 볼 수 있어요.
                      </Text>
                      <View className="mt-2.5 flex-row">
                        <MiniBtn onPress={() => confirmDelete(t.id)}>삭제</MiniBtn>
                      </View>
                    </>
                  )}
                  {t.status === 'posted' && (
                    <View className="mt-3 flex-row items-center gap-1.5">
                      <Icon name="bookmark" size={14} className="text-text-3" />
                      <Text variant="meta" tone="text3">
                        {t.saves}명이 저장했어요
                      </Text>
                      <View className="ml-auto">
                        <MiniBtn onPress={() => confirmDelete(t.id)}>삭제</MiniBtn>
                      </View>
                    </View>
                  )}
                  {t.status === 'hidden' && (
                    <View className="mt-3 rounded-inset bg-inset px-4 py-3">
                      <Text variant="sub" tone="text2">
                        {t.reason}
                      </Text>
                      <View className="mt-2.5 flex-row gap-2">
                        <MiniBtn icon="pencil" onPress={() => router.push('/knowhow/write')}>
                          고쳐서 다시 요청
                        </MiniBtn>
                        <MiniBtn onPress={() => confirmDelete(t.id)}>삭제</MiniBtn>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            {tcat === 'mine' && ml.length === 0 && <EmptyNote>아직 쓴 팁이 없어요</EmptyNote>}
            {tcat !== 'mine' && feed.isPending && <Skeleton variant="list" />}
            {tcat !== 'mine' &&
              tl.map((t) => (
                <View key={t.id} className="rounded-card bg-card px-5 pb-3 pt-5">
                  <View className="flex-row items-center gap-1.5">
                    <Text variant="meta" tone="text3">
                      {t.author}
                    </Text>
                    <Text variant="meta" tone="text3">
                      ·
                    </Text>
                    <Text variant="meta" tone="text3">
                      {t.category}
                    </Text>
                    <View
                      className={cn(
                        'ml-auto rounded-tag px-1.5 py-0.5',
                        t.verified ? 'bg-fill' : 'border border-accent-line', // ds-ok: 확인 전 팁 = 강조 외곽선
                      )}>
                      <Text
                        variant="tiny"
                        weight="medium"
                        tone={t.verified ? 'text2' : 'accentInk'}>
                        {t.verified ? '운영자 확인' : '확인 전 팁'}
                      </Text>
                    </View>
                  </View>
                  <Text weight="semibold" className="mt-2.5">
                    {t.title}
                  </Text>
                  <Text variant="sub" tone="text2" className="mt-1">
                    {t.body}
                  </Text>
                  <View className="mt-3 flex-row items-center">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.saved ? '저장 취소' : '저장'}
                      accessibilityState={{ selected: !!t.saved }}
                      onPress={() => {
                        const raw = feed.raw.find((x) => String(x.id) === t.id);
                        if (raw)
                          tipSave.mutate(
                            { tip: raw, save: !t.saved },
                            { onError: () => showToast('저장하지 못했어요. 다시 시도해 주세요') },
                          );
                      }}
                      className="-ml-2 h-9 flex-row items-center gap-1.5 px-2 active:opacity-70">
                      <Icon
                        name={t.saved ? 'bookmarkFill' : 'bookmark'}
                        size={16}
                        className={t.saved ? 'text-text-1' : 'text-text-3'}
                      />
                      <Text
                        variant="sub"
                        weight={t.saved ? 'semibold' : undefined}
                        tone={t.saved ? 'text1' : 'text3'}>
                        {t.saves > 0 ? t.saves.toLocaleString() : t.saved ? '저장함' : '저장'}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        report.mutate(
                          { id: Number(t.id), reason: '부적절한 내용' },
                          {
                            onSuccess: () => showToast('신고가 접수됐어요. 운영자가 검토할게요'),
                            onError: () => showToast('신고하지 못했어요. 다시 시도해 주세요'),
                          },
                        )
                      }
                      className="ml-auto h-9 flex-row items-center gap-1 px-2 active:opacity-70">
                      <Icon name="flag" size={14} className="text-text-off" />
                      <Text variant="sub" tone="textOff">
                        신고
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            {tcat !== 'mine' && !feed.isPending && tl.length === 0 && (
              <EmptyNote>
                {tcat === 'saved' ? '아직 저장한 팁이 없어요' : '아직 올라온 팁이 없어요'}
              </EmptyNote>
            )}
          </View>
        )}
      </StateGate>
    </Screen>
  );
}

function EmptyNote({ children }: { children: string }) {
  return (
    <View className="rounded-card bg-card py-12">
      <Text variant="sub" tone="text3" className="text-center">
        {children}
      </Text>
    </View>
  );
}

function Empty() {
  return <EmptyNote>찾는 게 없어요. 엄빠에게 물어볼까요?</EmptyNote>;
}
