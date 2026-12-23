import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { StateGate, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useGuide } from '@/entities/guide';
import { useMyProfile } from '@/entities/member';
import { useKnowledgeDocs, useKnowledgeLabel, type KnowledgeCategory } from '@/entities/knowledge';
import {
  toMyTipView,
  useDeleteTip,
  useMyTips,
  useReportTip,
  useTipCategoryLabel,
  useTipSave,
} from '@/entities/tip';
import { useFamilyRecipeList, useTipFeed } from '@/features/knowledge';
import { ApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { dateLabel } from '@/shared/lib/date-label';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import {
  Banner,
  Chips,
  Cta,
  ErrorState,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Pill,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Tile,
  TileGrid,
  TopTabs,
  type IllustName,
} from '@/shared/ui';

import { messages } from './messages';

const CAT_ART: Record<KnowledgeCategory, IllustName> = {
  COOKING: 'pot',
  LAUNDRY: 'shirt',
  CLEANING: 'spray',
  HOUSING: 'house',
  GROCERY: 'basket',
};
const CAT_KEYS = ['all', 'COOKING', 'LAUNDRY', 'CLEANING', 'HOUSING', 'GROCERY'] as const;
const TAB_KEYS = ['guide', 'recipe', 'tips'] as const;
const REPORT_REASONS = {
  ad: '광고 · 홍보',
  wrong: '틀리거나 위험한 방법',
  abuse: '욕설 · 불쾌한 내용',
  personal: '개인정보 노출',
  other: '기타',
} as const;
type ReportReason = keyof typeof REPORT_REASONS;
const REPORT_KEYS = Object.keys(REPORT_REASONS) as ReportReason[];
const isConflict = (e: Error) => e instanceof ApiError && e.status === 409;
type Tab = (typeof TAB_KEYS)[number];

function MyGuideRow({ id }: { id: number }) {
  const m = useT(messages);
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
          {m.done(done, all.length)}
        </Text>
      </View>
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}

export function KnowhowPage() {
  const params = useLocalSearchParams<{ tab?: string; mine?: string }>();
  const tab: Tab = params.tab === 'recipe' || params.tab === 'tips' ? params.tab : 'guide';
  const m = useT(messages);
  const knowledgeLabel = useKnowledgeLabel();
  const tipCategory = useTipCategoryLabel();
  const cats = CAT_KEYS.map((k) => [k, k === 'all' ? m.all : knowledgeLabel[k]] as const);
  const tabs = TAB_KEYS.map((k) => [k, m.tabs[k]] as const);
  const [cat, setCat] = useState<(typeof CAT_KEYS)[number]>('all');
  const [tcat, setTcat] = useState<'all' | 'saved' | 'mine'>(() => (params.mine ? 'mine' : 'all'));
  const [seenMine, setSeenMine] = useState(params.mine);
  if (params.mine !== seenMine) {
    setSeenMine(params.mine);
    if (params.mine) setTcat('mine');
  }
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const showToast = useStore((s) => s.showToast);
  const blockTipAuthor = useStore((s) => s.blockTipAuthor);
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
  const rejectedRecipes = familyList.rejected;
  const myId = useMyProfile().data?.id;
  const { approve, reject, remove: removeRecipe } = useFamilyRecipeActions();
  const [reportId, setReportId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason | null>(null);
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
  const confirmBlock = (tipId: string) => {
    const raw = feed.raw.find((x) => String(x.id) === tipId);
    if (!raw) return;
    Alert.alert(m.blockTitle, m.blockBody, [
      { text: m.cancel, style: 'cancel' },
      {
        text: m.block,
        style: 'destructive',
        onPress: () => {
          blockTipAuthor(raw.memberId);
          report.mutate({ id: raw.id, reason: '사용자 차단' });
          showToast(m.blocked);
        },
      },
    ]);
  };
  const openReport = (id: number) => {
    setReportReason(null);
    setReportId(id);
  };
  const submitReport = () => {
    if (reportId === null || !reportReason) return;
    report.mutate(
      { id: reportId, reason: REPORT_REASONS[reportReason] },
      {
        onSuccess: () => {
          setReportId(null);
          showToast(m.reported);
        },
        onError: (e) => {
          if (isConflict(e)) setReportId(null);
          showToast(isConflict(e) ? m.alreadyReported : m.reportFailed);
        },
      },
    );
  };
  const reviewFail = (e: Error) => showToast(isConflict(e) ? m.recipeChanged : m.actionFailed);
  const confirmRecipeDelete = (id: number) =>
    Alert.alert(m.recipeDeleteTitle, undefined, [
      { text: m.cancel, style: 'cancel' },
      {
        text: m.delete,
        style: 'destructive',
        onPress: () => removeRecipe.mutate(id, { onError: () => showToast(m.deleteFailed) }),
      },
    ]);
  const confirmDelete = (id: number) =>
    Alert.alert(m.deleteTitle, m.deleteBody, [
      { text: m.cancel, style: 'cancel' },
      {
        text: m.delete,
        style: 'destructive',
        onPress: () =>
          deleteTip.mutate(id, {
            onSuccess: () => showToast(m.deleted),
            onError: () => showToast(m.deleteFailed),
          }),
      },
    ]);

  const header = (
    <>
      <MainHeader
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={m.search}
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
              placeholder={m.searchPlaceholder}
              placeholderTextColor={colors.textOff}
              accessibilityLabel={m.search}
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
        items={tabs}
        value={tab}
        onChange={(k) => router.setParams({ tab: k === 'guide' ? undefined : k })}
      />
      {tab === 'guide' && <Chips items={cats} value={cat} onChange={setCat} />}
      {tab === 'tips' && (
        <Chips
          items={[
            ['all', m.all],
            ['saved', m.savedTips],
            ['mine', m.myTips(myTips.length)],
          ]}
          value={tcat}
          onChange={setTcat}
        />
      )}
    </>
  );

  return (
    <Screen header={header} contentClassName={tab === 'recipe' ? 'pt-4' : undefined}>
      <StateGate skeleton="tiles" className="">
        {tab === 'guide' && (
          <View className="mb-3 gap-2.5">
            <Banner
              icon="write"
              title={m.guideBanner}
              sub={m.guideBannerSub}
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
                  label={knowledgeLabel[g.category]}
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
              title={m.recipeWrite}
              sub={m.recipeWriteSub}
              onPress={() => router.push('/knowhow/recipe-write')}
            />
            <Banner
              icon="sparkleFill"
              title={m.recommend}
              sub={m.recommendSub}
              onPress={() => router.push('/knowhow/recommend')}
            />
          </View>
        )}
        {tab === 'recipe' && pendingRecipes.length + rejectedRecipes.length > 0 && (
          <View className="mb-3">
            <SectionTitle>{m.pendingTitle}</SectionTitle>
            <ListCard>
              {pendingRecipes.map((r, i) => {
                const mine = r.authorMemberId === myId;
                const target = { id: r.id, version: r.version };
                return (
                  <Row
                    key={r.id}
                    divider={i > 0}
                    title={r.title}
                    sub={mine ? m.pendingMine : m.pendingOther}
                    right={
                      mine ? (
                        <Text variant="sub" weight="medium" tone="text3">
                          {m.waiting}
                        </Text>
                      ) : (
                        <View className="flex-row gap-2">
                          <MiniBtn onPress={() => reject.mutate(target, { onError: reviewFail })}>
                            {m.reject}
                          </MiniBtn>
                          <MiniBtn
                            onPress={() =>
                              approve.mutate(target, {
                                onSuccess: () => showToast(m.approved),
                                onError: reviewFail,
                              })
                            }>
                            {m.approve}
                          </MiniBtn>
                        </View>
                      )
                    }
                  />
                );
              })}
              {rejectedRecipes.map((r, i) => (
                <Row
                  key={r.id}
                  divider={pendingRecipes.length + i > 0}
                  title={r.title}
                  sub={m.rejectedMine}
                  right={<MiniBtn onPress={() => confirmRecipeDelete(r.id)}>{m.delete}</MiniBtn>}
                />
              ))}
            </ListCard>
          </View>
        )}
        {tab === 'recipe' &&
          (familyList.isPending ? (
            <Skeleton variant="tiles" />
          ) : familyList.isError ? (
            <ErrorState onRetry={() => familyList.refetch()} />
          ) : rl.length === 0 ? (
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
                    date={m.recipeMeta(r.minutes, need)}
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
              title={m.tipShare}
              sub={m.tipShareSub}
              onPress={() => router.push('/knowhow/write')}
            />
            {tcat === 'mine' && myTipsQuery.isPending && <Skeleton variant="list" />}
            {tcat === 'mine' && myTipsQuery.isError && (
              <ErrorState onRetry={() => myTipsQuery.refetch()} />
            )}
            {tcat === 'mine' &&
              ml.map((t) => (
                <View key={t.id} className="rounded-card bg-card px-5 pb-4 pt-5">
                  <View className="flex-row items-center gap-1.5">
                    <Text variant="meta" tone="text3">
                      {tipCategory(t.category)}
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
                        {m.status[t.status]}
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
                        {m.reviewNote}
                      </Text>
                      <View className="mt-2.5 flex-row">
                        <MiniBtn onPress={() => confirmDelete(t.id)}>{m.delete}</MiniBtn>
                      </View>
                    </>
                  )}
                  {t.status === 'posted' && (
                    <View className="mt-3 flex-row items-center gap-1.5">
                      <Icon name="bookmark" size={14} className="text-text-3" />
                      <Text variant="meta" tone="text3">
                        {m.saves(t.saves)}
                      </Text>
                      <View className="ml-auto">
                        <MiniBtn onPress={() => confirmDelete(t.id)}>{m.delete}</MiniBtn>
                      </View>
                    </View>
                  )}
                  {t.status === 'hidden' && (
                    <View className="mt-3 rounded-inset bg-inset px-4 py-3">
                      <Text variant="sub" tone="text2">
                        {t.reason}
                      </Text>
                      <View className="mt-2.5 flex-row gap-2">
                        <MiniBtn
                          icon="pencil"
                          onPress={() =>
                            router.push({
                              pathname: '/knowhow/write',
                              params: { id: String(t.id) },
                            })
                          }>
                          {m.resubmit}
                        </MiniBtn>
                        <MiniBtn onPress={() => confirmDelete(t.id)}>{m.delete}</MiniBtn>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            {tcat === 'mine' && myTipsQuery.isSuccess && ml.length === 0 && (
              <EmptyNote>{m.noMine}</EmptyNote>
            )}
            {tcat !== 'mine' && feed.isPending && <Skeleton variant="list" />}
            {tcat !== 'mine' && feed.isError && <ErrorState onRetry={() => feed.refetch()} />}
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
                      {tipCategory(t.category)}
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
                        {t.verified ? m.verified : m.unverified}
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
                      accessibilityLabel={t.saved ? m.unsave : m.save}
                      accessibilityState={{ selected: !!t.saved }}
                      onPress={() => {
                        const raw = feed.raw.find((x) => String(x.id) === t.id);
                        if (raw)
                          tipSave.mutate(
                            { tip: raw, save: !t.saved },
                            { onError: () => showToast(m.saveFailed) },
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
                        {t.saves > 0 ? t.saves.toLocaleString() : t.saved ? m.saved : m.save}
                      </Text>
                    </Pressable>
                    {feed.raw.find((x) => String(x.id) === t.id)?.memberId !== myId && (
                      <>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => openReport(Number(t.id))}
                          className="ml-auto h-9 flex-row items-center gap-1 px-2 active:opacity-70">
                          <Icon name="flag" size={14} className="text-text-off" />
                          <Text variant="sub" tone="textOff">
                            {m.report}
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => confirmBlock(t.id)}
                          className="h-9 flex-row items-center gap-1 px-2 active:opacity-70">
                          <Icon name="close" size={14} className="text-text-off" />
                          <Text variant="sub" tone="textOff">
                            {m.block}
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              ))}
            {tcat !== 'mine' && !feed.isPending && !feed.isError && tl.length === 0 && (
              <EmptyNote>{tcat === 'saved' ? m.noSaved : m.noTips}</EmptyNote>
            )}
          </View>
        )}
      </StateGate>
      <Sheet visible={reportId !== null} onClose={() => !report.isPending && setReportId(null)}>
        <Text variant="head">{m.reportTitle}</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          {m.reportBody}
        </Text>
        <View className="mt-4 flex-row flex-wrap gap-2">
          {REPORT_KEYS.map((k) => (
            <Pill key={k} size="md" on={reportReason === k} onPress={() => setReportReason(k)}>
              {m.reportReasons[k]}
            </Pill>
          ))}
        </View>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setReportId(null)}>
              {m.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta tone="danger" disabled={!reportReason || report.isPending} onPress={submitReport}>
              {m.report}
            </Cta>
          </View>
        </View>
      </Sheet>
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
  const m = useT(messages);
  return <EmptyNote>{m.empty}</EmptyNote>;
}
