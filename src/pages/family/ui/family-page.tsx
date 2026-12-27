import { isUsableClone, useClones } from '@/entities/clone';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { useConnections } from '@/entities/connection';
import { useDeleteQuestion } from '@/entities/parent-question';
import { useSendWellbeing } from '@/entities/daily-care';
import { StateGate, useStore, type Question } from '@/entities/demo';
import { ApiError } from '@/shared/api';
import { MainHeader } from '@/features/main-header';
import {
  useReceivedPosts,
  useSentPosts,
  useSharedPostActions,
  type SharedPost,
} from '@/entities/shared-post';
import { InviteSheet } from '@/features/invite';
import {
  PostPhoto,
  ReportPostButton,
  ReportPostSheet,
  ago,
  useParents,
  usePeople,
  useReceivedLetters,
  useSentLetters,
} from '@/features/family';
import { cn } from '@/shared/lib/cn';
import { tr, useT } from '@/shared/lib/i18n';
import {
  Avatar,
  Banner,
  Chips,
  Cta,
  EmptyState,
  ErrorState,
  Hero,
  Icon,
  Illust,
  Screen,
  Sheet,
  Skeleton,
  Text,
  TextArea,
  Tile,
  TileGrid,
  TopTabs,
} from '@/shared/ui';

import { messages } from './messages';

const DATE: Record<string, string> = {
  '12월 2일': '2026.12.02',
  '11월 28일': '2026.11.28',
  '오늘 오전': '2026.12.04',
  방금: '2026.12.04',
  오늘: '2026.12.04',
};

function audienceOf(post: SharedPost, people: ConnectedPerson[]) {
  const names = post.targetMemberIds
    .map((id) => people.find((p) => p.memberId === id)?.name)
    .filter((n): n is string => !!n);
  return names.length ? names.join(', ') : tr(messages).people(post.targetMemberIds.length);
}

type ConnectedPerson = ReturnType<typeof usePeople>['people'][number];
type FeedPost = SharedPost & { mine: boolean };

const TAB_KEYS = ['letters', 'feed'] as const;

export function FamilyPage() {
  const params = useLocalSearchParams<{ tab?: string; question?: string }>();
  const tab = params.tab === 'feed' && !params.question ? 'feed' : 'letters';
  const qc = useQueryClient();
  const t = useT(messages);
  const tabs = TAB_KEYS.map((k) => [k, t.tabs[k]] as const);
  return (
    <Screen
      onRefresh={() => qc.refetchQueries({ type: 'active' })}
      header={
        <>
          <MainHeader />
          <TopTabs
            items={tabs}
            value={tab}
            onChange={(k) => router.setParams({ tab: k === 'feed' ? 'feed' : undefined })}
          />
        </>
      }
      contentClassName="pt-4">
      <StateGate skeleton={tab === 'letters' ? 'feed' : 'list'} empty={<NoFamily />}>
        {tab === 'letters' ? <Letters /> : <Feed />}
      </StateGate>
    </Screen>
  );
}

function useNoFamily() {
  const { people, isPending, isError } = usePeople();
  return !isPending && !isError && people.length === 0;
}

function Ring() {
  // ds-ok: 선택·클론 활성 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

function Letters() {
  const t = useT(messages);
  const { letters: questions, isPending, isError, refetch } = useSentLetters();
  const cloneQuery = useClones();
  const clones = cloneQuery.data ?? [];
  const { parents } = useParents();
  const activeN = clones.filter((c) => c.status === 'ACTIVE').length;
  const progressN = clones.filter((c) => c.status !== 'ACTIVE' && c.status !== 'RELEASED').length;
  const [box, setBox] = useState<'got' | 'sent'>('got');
  const [openId, setOpenId] = useState<string | null>(null);
  const open = questions.find((q) => q.id === openId) ?? null;
  const [visible, setVisible] = useState(false);
  const { question: target } = useLocalSearchParams<{ question?: string }>();
  const showGone = useStore((s) => s.showToast);
  // 답장 알림으로 들어오면 그 편지를 연다. 방금 온 답이 '기다리는 중'으로 보이지 않게 먼저 새로 받는다.
  useEffect(() => {
    if (!target) return;
    let live = true;
    void refetch().then(({ data }) => {
      if (!live) return;
      const q = data?.find((x) => String(x.id) === target);
      if (q) {
        setBox(q.parentAnswer ? 'got' : 'sent');
        setOpenId(target);
        setVisible(true);
      } else if (data) {
        showGone(t.questionGone);
      }
      router.setParams({ question: undefined, tab: undefined });
    });
    return () => {
      live = false;
    };
  }, [target, refetch, showGone, t]);
  const got = questions.filter((q) => q.status === 'answered');
  const sent = questions.filter((q) => q.status === 'waiting');
  const list = box === 'got' ? got : sent;
  const receivedLetters = useReceivedLetters();
  const received = receivedLetters.letters;
  const noFamily = useNoFamily();
  const toReply = received.filter((q) => q.status === 'waiting').length;
  const connections = useConnections().data ?? [];
  const iAmParent = connections.some(
    (c) =>
      c.relationType === 'PARENT' &&
      c.parentMemberId != null &&
      c.parentMemberId !== c.counterpartMemberId,
  );
  const hasParent = connections.some(
    (c) => c.relationType === 'PARENT' && c.parentMemberId === c.counterpartMemberId,
  );
  const showToast = useStore((s) => s.showToast);
  const wellbeing = useSendWellbeing();
  const sendWellbeing = () => {
    if (wellbeing.isPending) return;
    wellbeing.mutate(undefined, {
      onSuccess: (r) => showToast(r.sent ? t.wellbeingSent : t.wellbeingAlready),
      onError: (e) =>
        showToast(e instanceof ApiError && e.status === 409 ? e.message : t.wellbeingFailed),
    });
  };
  const askClone =
    cloneQuery.isSuccess && activeN + progressN === 0 && (parents.length > 0 || !iAmParent);
  const loaded = !isPending && !isError && !receivedLetters.isPending && !receivedLetters.isError;

  if (noFamily && loaded && !questions.length && !received.length) return <NoFamily />;

  return (
    <View>
      <View className="gap-3 pt-4">
        {(received.length > 0 || iAmParent) && (
          <Banner
            icon="bubbleFill"
            title={toReply ? t.toReply(toReply) : t.parentHome}
            sub={toReply ? t.toReplySub : t.parentHomeSub}
            onPress={() => router.push('/parent')}
          />
        )}
        {hasParent && (
          <Banner
            icon="sendFill"
            title={t.wellbeingTitle}
            sub={wellbeing.isPending ? t.wellbeingSending : t.wellbeingSub}
            onPress={sendWellbeing}
          />
        )}
        <Banner
          icon="sparkleFill"
          title={askClone ? t.cloneAsk : t.cloneTitle}
          sub={activeN + progressN === 0 ? t.cloneEmpty : t.cloneStatus(activeN, progressN)}
          onPress={() =>
            router.push(
              askClone ? { pathname: '/family/clone', params: { ask: '1' } } : '/family/clone',
            )
          }
        />
        <Hero
          date={t.heroDate}
          title={t.heroTitle}
          art={<Illust name="letter" size={108} glow />}
          cta={t.heroCta}
          onCta={() => router.push('/family/ask')}
        />
      </View>
      <View className="-mx-4">
        <Chips
          items={[
            ['got', t.got(got.length)],
            ['sent', t.sent(sent.length)],
          ]}
          value={box}
          onChange={setBox}
        />
      </View>
      {isPending ? (
        <Skeleton variant="list" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : list.length === 0 ? (
        <Text variant="sub" tone="text3" className="py-6 text-center">
          {box === 'got' ? t.noGot : t.noSent}
        </Text>
      ) : (
        <TileGrid>
          {list.map((q) => (
            <Tile
              key={q.id}
              art={<Illust name={q.status === 'answered' ? 'letter' : 'envelope'} size={80} />}
              label={q.status === 'answered' ? 'From.' : 'To.'}
              title={`${q.to} · ${q.text}`}
              date={q.status === 'answered' ? (DATE[q.asked] ?? q.asked) : t.waitingReply}
              onPress={() => {
                setOpenId(q.id);
                setVisible(true);
              }}
            />
          ))}
        </TileGrid>
      )}
      <AnswerSheet q={open} visible={visible} onClose={() => setVisible(false)} />
    </View>
  );
}

function AnswerSheet({
  q,
  visible,
  onClose,
}: {
  q: Question | null;
  visible: boolean;
  onClose: () => void;
}) {
  const t = useT(messages);
  const cur = q;
  const del = useDeleteQuestion();
  const showToast = useStore((s) => s.showToast);
  const confirmDelete = (id: number) =>
    Alert.alert(t.deleteQuestionTitle, t.deleteQuestionBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          del.mutate(id, {
            onSuccess: () => {
              showToast(t.questionDeleted);
              onClose();
            },
            onError: (e) =>
              showToast(
                e instanceof ApiError && e.status === 409 ? t.questionAnswered : t.deleteFailed,
              ),
          }),
      },
    ]);
  return (
    <Sheet visible={visible && !!cur} onClose={onClose}>
      {cur && (
        <>
          <Text variant="meta" tone="text3">
            {cur.status === 'answered' ? 'From.' : 'To.'} {cur.to} · {DATE[cur.asked] ?? cur.asked}
          </Text>
          <Text variant="head" className="mt-2">
            {cur.text}
          </Text>
          <View className="mt-4 rounded-inset bg-inset p-4">
            {cur.status === 'answered' ? (
              <>
                <Text>{cur.answer}</Text>
                <Text variant="meta" tone="text3" className="mt-2">
                  {t.writtenBy(cur.to)}
                </Text>
              </>
            ) : (
              <Text tone="text3">{t.waitingReply}</Text>
            )}
          </View>
          <View className="mt-5">
            {cur.addedToFamily ? (
              <Cta tone="fill" onPress={onClose}>
                {t.savedToFamily}
              </Cta>
            ) : (
              <Cta tone="fill" onPress={onClose}>
                {t.close}
              </Cta>
            )}
            {cur.status === 'waiting' && (
              <Cta
                tone="danger"
                icon="trash"
                className="mt-2"
                disabled={del.isPending}
                onPress={() => confirmDelete(Number(cur.id))}>
                {t.deleteQuestion}
              </Cta>
            )}
          </View>
        </>
      )}
    </Sheet>
  );
}

function Feed() {
  const t = useT(messages);
  const sent = useSentPosts();
  const received = useReceivedPosts();
  const { people } = usePeople();
  const noFamily = useNoFamily();
  const activeClones = new Set(
    (useClones().data ?? []).filter(isUsableClone).map((c) => c.parentMemberId),
  );
  const [invite, setInvite] = useState(false);
  const [menu, setMenu] = useState<{ post: SharedPost; key: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportId, setReportId] = useState<number | null>(null);
  const posts: FeedPost[] = [
    ...(sent.data ?? []).map((p) => ({ ...p, mine: true })),
    ...(received.data ?? []).map((p) => ({ ...p, mine: false })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const authorOf = (p: FeedPost) =>
    p.mine
      ? t.me
      : p.displayName?.trim() ||
        (people.find((x) => x.memberId === p.authorMemberId)?.name ?? t.family);

  if (noFamily && sent.isSuccess && received.isSuccess && !posts.length) return <NoFamily />;

  let list;
  if (sent.isPending || received.isPending) list = <Skeleton variant="list" />;
  else if (sent.isError || received.isError)
    list = (
      <ErrorState
        onRetry={() => {
          sent.refetch();
          received.refetch();
        }}
      />
    );
  else if (!posts.length)
    list = (
      <Text variant="sub" tone="text3" className="py-6 text-center">
        {t.noPosts}
      </Text>
    );
  else
    list = posts.map((p) => (
      <View key={`${p.mine ? 's' : 'r'}${p.id}`} className="overflow-hidden rounded-card bg-card">
        <View className="flex-row items-center gap-3 px-5 pt-5">
          <Avatar name={authorOf(p)} size={36} />
          <View className="min-w-0 flex-1">
            <Text weight="semibold">{authorOf(p)}</Text>
            <View className="flex-row items-center gap-1">
              <Text variant="meta" tone="text3">
                {ago(p.createdAt)} ·
              </Text>
              <Icon name="lock" size={12} className="text-text-3" />
              <Text variant="meta" tone="text3" numberOfLines={1} className="shrink">
                {p.mine ? audienceOf(p, people) : t.sharedWithMe}
              </Text>
            </View>
          </View>
          {p.mine && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.managePost}
              onPress={() => {
                setMenu((m) => ({ post: p, key: (m?.key ?? 0) + 1 }));
                setMenuOpen(true);
              }}
              hitSlop={6}
              className="-mr-2 size-10 items-center justify-center active:opacity-70">
              <Icon name="moreHorizontal" size={20} className="text-text-off" />
            </Pressable>
          )}
          {!p.mine && <ReportPostButton onPress={() => setReportId(p.id)} />}
        </View>
        {!!p.caption && <Text className="px-5 pt-3">{p.caption}</Text>}
        <PostPhoto post={p} />
        <View className="h-5" />
      </View>
    ));

  return (
    <View className="gap-3 pt-4">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0 rounded-card bg-card"
        contentContainerClassName="gap-4 p-5">
        {people.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={t.managePerson(p.name, p.relation)}
            onPress={() => router.push(`/family/person/${p.id}`)}
            className={cn(
              'w-12 shrink-0 items-center active:opacity-70',
              p.status === 'invited' && 'opacity-40',
            )}>
            <View>
              <Avatar name={p.name} size={48} />
              {activeClones.has(p.memberId) && <Ring />}
            </View>
            <Text variant="meta" weight="medium" numberOfLines={1} className="mt-2">
              {p.name}
            </Text>
            <Text variant="tiny" tone="text3" numberOfLines={1}>
              {p.status === 'invited' ? t.pending : p.relation}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => setInvite(true)}
          className="w-12 shrink-0 items-center active:opacity-70">
          <View className="size-12 items-center justify-center rounded-chip bg-fill">
            <Icon name="plus" size={20} className="text-text-2" />
          </View>
          <Text variant="meta" weight="medium" tone="text2" className="mt-2">
            {t.invite}
          </Text>
        </Pressable>
      </ScrollView>
      <Banner
        icon="image"
        title={t.shareToday}
        sub={t.shareTodaySub}
        onPress={() => router.push('/family/post')}
      />
      {list}
      <InviteSheet who={invite ? '가족' : null} onClose={() => setInvite(false)} />
      <ReportPostSheet postId={reportId} onClose={() => setReportId(null)} />
      {menu && (
        <PostMenu
          key={menu.key}
          post={menu.post}
          visible={menuOpen}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </View>
  );
}

function NoFamily() {
  const t = useT(messages);
  const [invite, setInvite] = useState<string | null>(null);
  return (
    <View className="pt-4">
      <EmptyState art="heart" title={t.noFamily} sub={t.noFamilySub}>
        <Cta onPress={() => setInvite('부모님')}>{t.inviteParent}</Cta>
        <Cta tone="fill" onPress={() => setInvite('형제자매 · 친구')}>
          {t.inviteOthers}
        </Cta>
      </EmptyState>
      <Text variant="meta" tone="text3" className="px-1 pt-3 text-center">
        {t.inviteNote}
      </Text>
      <InviteSheet who={invite} onClose={() => setInvite(null)} />
    </View>
  );
}

function PostMenu({
  post,
  visible,
  onClose,
}: {
  post: SharedPost;
  visible: boolean;
  onClose: () => void;
}) {
  const t = useT(messages);
  const { people } = usePeople();
  const { remove, setTargets, setCaption } = useSharedPostActions();
  const showToast = useStore((s) => s.showToast);
  const connected = people.filter((p) => p.status === 'connected' && p.perms.feed);
  const [mode, setMode] = useState<'menu' | 'audience' | 'delete' | 'edit'>('menu');
  const [caption, setCaptionText] = useState(post.caption);
  const nextCaption = caption.trim();
  const [to, setTo] = useState(
    connected.filter((p) => post.targetMemberIds.includes(p.memberId)).map((p) => p.memberId),
  );

  let body;
  if (mode === 'edit') {
    body = (
      <>
        <Text variant="head">{t.editPost}</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          {t.editSub}
        </Text>
        <TextArea
          className="mt-4"
          value={caption}
          onChangeText={setCaptionText}
          maxLength={500}
          accessibilityLabel={t.editPost}
          autoFocus
        />
        <Cta
          className="mt-6"
          disabled={!nextCaption || nextCaption === post.caption.trim()}
          onPress={() => {
            setCaption.mutate(
              { id: post.id, caption: nextCaption },
              { onError: () => showToast(t.editFailed) },
            );
            showToast(t.edited);
            onClose();
          }}>
          {t.save}
        </Cta>
      </>
    );
  } else if (mode === 'delete') {
    body = (
      <>
        <Text variant="head">{t.deleteTitle}</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          {t.deleteBody}
        </Text>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={onClose}>
              {t.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              onPress={() => {
                remove.mutate(post.id, {
                  onError: () => showToast(t.deleteFailed),
                });
                showToast(t.deleted);
                onClose();
              }}>
              {t.delete}
            </Cta>
          </View>
        </View>
      </>
    );
  } else if (mode === 'audience') {
    body = (
      <>
        <Text variant="head">{t.audienceTitle}</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          {t.audienceSub}
        </Text>
        <View className="mt-5 flex-row flex-wrap gap-4">
          {connected.map((p) => {
            const on = to.includes(p.memberId);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setTo(on ? to.filter((x) => x !== p.memberId) : [...to, p.memberId])}
                className={cn('items-center gap-1.5', !on && 'opacity-35')}>
                <View>
                  <Avatar name={p.name} size={44} />
                  {on && <Ring />}
                </View>
                <Text variant="meta" weight="medium">
                  {p.name}
                </Text>
                <Text variant="tiny" tone="text3" className="-mt-1">
                  {p.relation}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Cta
          className="mt-6"
          disabled={!to.length}
          onPress={() => {
            setTargets.mutate(
              { id: post.id, targetMemberIds: to },
              { onError: () => showToast(t.changeFailed) },
            );
            showToast(t.changed(to.length));
            onClose();
          }}>
          {t.save}
        </Cta>
      </>
    );
  } else {
    body = (
      <>
        <Text variant="meta" tone="text3">
          {ago(post.createdAt)} · {audienceOf(post, people)}
        </Text>
        <Text variant="head" numberOfLines={2} className="mt-1">
          {post.caption}
        </Text>
        <View className="mt-5 gap-2">
          <Cta tone="fill" icon="pencil" onPress={() => setMode('edit')}>
            {t.editPost}
          </Cta>
          <Cta tone="fill" icon="lock" onPress={() => setMode('audience')}>
            {t.changeAudience}
          </Cta>
          <Cta tone="danger" icon="trash" onPress={() => setMode('delete')}>
            {t.deletePost}
          </Cta>
        </View>
      </>
    );
  }

  return (
    <Sheet visible={visible} onClose={onClose}>
      {body}
    </Sheet>
  );
}
