import { useClones } from '@/entities/clone';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { StateGate, useStore, type Question } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import {
  useReceivedPosts,
  useSentPosts,
  useSharedPostActions,
  type SharedPost,
} from '@/entities/shared-post';
import { InviteSheet } from '@/features/invite';
import { PostPhoto, ago, usePeople, useReceivedLetters, useSentLetters } from '@/features/family';
import { withGa } from '@/shared/lib/josa';
import { cn } from '@/shared/lib/cn';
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
  Tile,
  TileGrid,
  TopTabs,
} from '@/shared/ui';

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
  return names.length ? names.join(', ') : `${post.targetMemberIds.length}명`;
}

type ConnectedPerson = ReturnType<typeof usePeople>['people'][number];
type FeedPost = SharedPost & { mine: boolean };

const TABS = [
  ['letters', '답장함'],
  ['feed', '소식'],
] as const;

export function FamilyPage() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'feed' ? 'feed' : 'letters';
  const qc = useQueryClient();
  return (
    <Screen
      onRefresh={() => qc.refetchQueries({ type: 'active' })}
      header={
        <>
          <MainHeader />
          <TopTabs
            items={TABS}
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

function Ring() {
  // ds-ok: 선택·클론 활성 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

function Letters() {
  const { letters: questions, isPending, isError, refetch } = useSentLetters();
  const clones = useClones().data ?? [];
  const activeN = clones.filter((c) => c.status === 'ACTIVE').length;
  const progressN = clones.filter((c) => c.status !== 'ACTIVE' && c.status !== 'RELEASED').length;
  const [box, setBox] = useState<'got' | 'sent'>('got');
  const [open, setOpen] = useState<Question | null>(null);
  const [visible, setVisible] = useState(false);
  const got = questions.filter((q) => q.status === 'answered');
  const sent = questions.filter((q) => q.status === 'waiting');
  const list = box === 'got' ? got : sent;
  const received = useReceivedLetters().letters;
  const toReply = received.filter((q) => q.status === 'waiting').length;

  return (
    <View>
      <View className="gap-3 pt-4">
        {received.length > 0 && (
          <Banner
            icon="bubbleFill"
            title={toReply ? `답장할 질문 ${toReply}개` : '받은 질문'}
            sub={toReply ? '자녀가 보낸 질문에 답장해 주세요' : '내가 답장한 질문을 볼 수 있어요'}
            onPress={() => router.push('/parent')}
          />
        )}
        <Banner
          icon="sparkleFill"
          title="부모 AI 클론 관리"
          sub={
            activeN + progressN === 0
              ? '부모님께 AI 클론을 요청해 보세요'
              : `${activeN}명 활성 · ${progressN}명 진행 중`
          }
          onPress={() => router.push('/family/clone')}
        />
        <Hero
          date="엄빠 AI가 모르는 건"
          title={'엄마 아빠한테 직접 물어봐요\n답장은 가족 노하우가 돼요'}
          art={<Illust name="letter" size={108} glow />}
          cta="질문 보내기"
          onCta={() => router.push('/family/ask')}
        />
      </View>
      <View className="-mx-4">
        <Chips
          items={[
            ['got', `받은 답장 ${got.length}`],
            ['sent', `보낸 질문 ${sent.length}`],
          ]}
          value={box}
          onChange={setBox}
        />
      </View>
      {isPending ? (
        <Skeleton variant="list" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <TileGrid>
          {list.map((q) => (
            <Tile
              key={q.id}
              art={<Illust name={q.status === 'answered' ? 'letter' : 'envelope'} size={80} />}
              label={q.status === 'answered' ? 'From.' : 'To.'}
              title={`${q.to} · ${q.text}`}
              date={q.status === 'answered' ? (DATE[q.asked] ?? q.asked) : '답장 기다리는 중'}
              onPress={() => {
                if (q.status !== 'answered') return;
                setOpen(q);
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
  const cur = q;
  return (
    <Sheet visible={visible && !!cur} onClose={onClose}>
      {cur && (
        <>
          <Text variant="meta" tone="text3">
            From. {cur.to} · {DATE[cur.asked] ?? cur.asked}
          </Text>
          <Text variant="head" className="mt-2">
            {cur.text}
          </Text>
          <View className="mt-4 rounded-inset bg-inset p-4">
            <Text>{cur.answer}</Text>
            <Text variant="meta" tone="text3" className="mt-2">
              {withGa(cur.to)} 직접 쓴 답장 · AI 아님
            </Text>
          </View>
          <View className="mt-5">
            {cur.addedToFamily ? (
              <Cta tone="fill" onPress={onClose}>
                가족 노하우에 저장돼 있어요
              </Cta>
            ) : (
              <Cta tone="fill" onPress={onClose}>
                닫기
              </Cta>
            )}
          </View>
        </>
      )}
    </Sheet>
  );
}

function Feed() {
  const sent = useSentPosts();
  const received = useReceivedPosts();
  const { people } = usePeople();
  const [invite, setInvite] = useState(false);
  const [menu, setMenu] = useState<{ post: SharedPost; key: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const posts: FeedPost[] = [
    ...(sent.data ?? []).map((p) => ({ ...p, mine: true })),
    ...(received.data ?? []).map((p) => ({ ...p, mine: false })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const authorOf = (p: FeedPost) =>
    p.mine
      ? '나'
      : p.displayName?.trim() ||
        (people.find((x) => x.memberId === p.authorMemberId)?.name ?? '가족');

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
        아직 올라온 소식이 없어요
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
                {p.mine ? audienceOf(p, people) : '나에게 공유'}
              </Text>
            </View>
          </View>
          {p.mine && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="글 관리"
              onPress={() => {
                setMenu((m) => ({ post: p, key: (m?.key ?? 0) + 1 }));
                setMenuOpen(true);
              }}
              hitSlop={6}
              className="-mr-2 size-10 items-center justify-center active:opacity-70">
              <Icon name="moreHorizontal" size={20} className="text-text-off" />
            </Pressable>
          )}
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
            accessibilityLabel={`${p.name} ${p.relation} 관리`}
            onPress={() => router.push(`/family/person/${p.id}`)}
            className={cn(
              'w-12 shrink-0 items-center active:opacity-70',
              p.status === 'invited' && 'opacity-40',
            )}>
            <View>
              <Avatar name={p.name} size={48} />
              {p.clone === 'active' && <Ring />}
            </View>
            <Text variant="meta" weight="medium" numberOfLines={1} className="mt-2">
              {p.name}
            </Text>
            <Text variant="tiny" tone="text3" numberOfLines={1}>
              {p.status === 'invited' ? '대기' : p.relation}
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
            초대
          </Text>
        </Pressable>
      </ScrollView>
      <Banner
        icon="image"
        title="오늘 있었던 일 공유하기"
        sub="고른 사람에게만 보여요"
        onPress={() => router.push('/family/post')}
      />
      {list}
      <InviteSheet who={invite ? '가족' : null} onClose={() => setInvite(false)} />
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
  const [invite, setInvite] = useState<string | null>(null);
  return (
    <>
      <EmptyState
        art="heart"
        title="아직 연결된 가족이 없어요"
        sub={
          '가족 없이도 엄빠 AI는 공공기관 자료로 답해요.\n부모님을 초대하면 직접 물어보고 노하우를 남길 수 있어요.'
        }>
        <Cta onPress={() => setInvite('부모님')}>부모님 초대하기</Cta>
        <Cta tone="fill" onPress={() => setInvite('형제자매 · 친구')}>
          형제자매 · 친구 초대하기
        </Cta>
      </EmptyState>
      <Text variant="meta" tone="text3" className="px-1 pt-3 text-center">
        초대받은 사람에게는 내가 고른 것만 보여요
      </Text>
      <InviteSheet who={invite} onClose={() => setInvite(null)} />
    </>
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
  const { people } = usePeople();
  const { remove, setTargets } = useSharedPostActions();
  const showToast = useStore((s) => s.showToast);
  const connected = people.filter((p) => p.status === 'connected' && p.perms.feed);
  const [mode, setMode] = useState<'menu' | 'audience' | 'delete'>('menu');
  const [to, setTo] = useState(
    connected.filter((p) => post.targetMemberIds.includes(p.memberId)).map((p) => p.memberId),
  );

  let body;
  if (mode === 'delete') {
    body = (
      <>
        <Text variant="head">이 글을 지울까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          사진도 함께 지워지고, 보던 사람에게도 바로 안 보여요.
        </Text>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={onClose}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              onPress={() => {
                remove.mutate(post.id, {
                  onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
                });
                showToast('글을 지웠어요');
                onClose();
              }}>
              지우기
            </Cta>
          </View>
        </View>
      </>
    );
  } else if (mode === 'audience') {
    body = (
      <>
        <Text variant="head">누구에게 보여줄까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          빼면 그 사람에게는 바로 안 보여요.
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
              { onError: () => showToast('바꾸지 못했어요. 다시 시도해 주세요') },
            );
            showToast(`${to.length}명에게 보이게 바꿨어요`);
            onClose();
          }}>
          저장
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
          <Cta tone="fill" icon="lock" onPress={() => setMode('audience')}>
            보여줄 사람 바꾸기
          </Cta>
          <Cta tone="danger" icon="trash" onPress={() => setMode('delete')}>
            글 지우기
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
