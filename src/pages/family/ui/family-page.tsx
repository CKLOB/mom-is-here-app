import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { MainHeader, StateGate, useStore, type Post, type Question } from '@/entities/demo';
import { InviteSheet } from '@/features/invite';
import { usePeople } from '@/features/people';
import { cn } from '@/shared/lib/cn';
import {
  Avatar,
  Banner,
  Chips,
  Cta,
  EmptyState,
  Hero,
  Icon,
  Illust,
  Screen,
  Sheet,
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

const TABS = [
  ['letters', '답장함'],
  ['feed', '소식'],
] as const;

export function FamilyPage() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'feed' ? 'feed' : 'letters';
  return (
    <Screen
      header={
        <>
          <MainHeader />
          <TopTabs
            items={TABS}
            value={tab}
            onChange={(k) => router.setParams({ tab: k === 'feed' ? 'feed' : undefined })}
          />
        </>
      }>
      <StateGate skeleton={tab === 'letters' ? 'feed' : 'list'} empty={<NoFamily />}>
        {tab === 'letters' ? <Letters /> : <Feed />}
      </StateGate>
    </Screen>
  );
}

/** 강조 외곽선 고리 (웹 ring-2 ring-offset-2). 레이아웃 크기는 그대로 둔다 */
function Ring() {
  // ds-ok: 선택·클론 활성 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

function Letters() {
  const questions = useStore((s) => s.questions);
  const interviewDone = useStore((s) => s.interviewDone);
  const [box, setBox] = useState<'got' | 'sent'>('got');
  const [open, setOpen] = useState<Question | null>(null);
  const [visible, setVisible] = useState(false);
  const got = questions.filter((q) => q.status === 'answered');
  const sent = questions.filter((q) => q.status === 'waiting');
  const list = box === 'got' ? got : sent;

  return (
    <View>
      <View className="gap-3 pt-4">
        <Banner
          icon="sparkleFill"
          title="부모 AI 클론 관리"
          sub={`엄마 활성 · 아빠 인터뷰 ${interviewDone}/20`}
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
  const questions = useStore((s) => s.questions);
  const requestFamily = useStore((s) => s.requestFamily);
  const showToast = useStore((s) => s.showToast);
  const cur = q ? (questions.find((x) => x.id === q.id) ?? q) : null;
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
              {cur.to}가 직접 쓴 답장 · AI 아님
            </Text>
          </View>
          <View className="mt-5">
            {cur.addedToFamily ? (
              <Cta tone="fill" onPress={onClose}>
                가족 노하우에 저장돼 있어요
              </Cta>
            ) : cur.familyRequested ? (
              <Cta tone="fill" onPress={onClose}>
                {`${cur.to}의 저장 동의를 기다리고 있어요`}
              </Cta>
            ) : (
              <Cta
                onPress={() => {
                  requestFamily(cur.id);
                  showToast(`${cur.to}에게 저장 동의를 요청했어요`);
                  onClose();
                }}>
                가족 노하우로 저장 요청
              </Cta>
            )}
          </View>
        </>
      )}
    </Sheet>
  );
}

function Feed() {
  const posts = useStore((s) => s.posts);
  const { people } = usePeople();
  const [invite, setInvite] = useState(false);
  const [menu, setMenu] = useState<{ post: Post; key: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
      {posts.map((p) => (
        <View key={p.id} className="overflow-hidden rounded-card bg-card">
          <View className="flex-row items-center gap-3 px-5 pt-5">
            <Avatar name={p.author} size={36} />
            <View className="min-w-0 flex-1">
              <Text weight="semibold">{p.mine ? '나' : p.author}</Text>
              <View className="flex-row items-center gap-1">
                <Text variant="meta" tone="text3">
                  {p.time} ·
                </Text>
                <Icon name="lock" size={12} className="text-text-3" />
                <Text variant="meta" tone="text3" numberOfLines={1} className="shrink">
                  {p.audience}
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
          <Text className="px-5 pt-3">{p.text}</Text>
          {p.photo && (
            <View className="mx-5 mt-4 h-44 items-center justify-center rounded-inset bg-inset">
              <Illust name={p.photo.label.includes('찌개') ? 'pot' : 'heart'} size={80} />
            </View>
          )}
          {p.reactions.length > 0 ? (
            <View className="mt-4 gap-1.5 px-5 pb-5 pt-1">
              {p.reactions.map((r, i) => (
                <Text key={i} variant="sub">
                  <Text variant="sub" weight="semibold">
                    {r.name}
                  </Text>{' '}
                  <Text variant="sub" tone="text2">
                    {r.text}
                  </Text>
                </Text>
              ))}
            </View>
          ) : (
            <View className="h-5" />
          )}
        </View>
      ))}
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

/** 연결된 가족이 없을 때 */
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

/** 내 글 관리: 보여줄 사람 바꾸기 · 지우기 (CON-02) */
function PostMenu({
  post,
  visible,
  onClose,
}: {
  post: Post;
  visible: boolean;
  onClose: () => void;
}) {
  const { people } = usePeople();
  const setPostAudience = useStore((s) => s.setPostAudience);
  const removePost = useStore((s) => s.removePost);
  const showToast = useStore((s) => s.showToast);
  const connected = people.filter((p) => p.status === 'connected');
  const [mode, setMode] = useState<'menu' | 'audience' | 'delete'>('menu');
  const [to, setTo] = useState(
    post.audience === '가족'
      ? connected.map((p) => p.id)
      : connected.filter((p) => post.audience.includes(p.name)).map((p) => p.id),
  );

  let body;
  if (mode === 'delete') {
    body = (
      <>
        <Text variant="head">이 글을 지울까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          사진과 댓글도 함께 지워지고, 보던 사람에게도 바로 안 보여요.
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
                removePost(post.id);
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
            const on = to.includes(p.id);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setTo(on ? to.filter((x) => x !== p.id) : [...to, p.id])}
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
            setPostAudience(
              post.id,
              connected
                .filter((p) => to.includes(p.id))
                .map((p) => p.name)
                .join(', '),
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
          {post.time} · {post.audience}
        </Text>
        <Text variant="head" numberOfLines={2} className="mt-1">
          {post.text}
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
