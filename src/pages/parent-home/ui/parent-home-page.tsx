import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useReceivedPosts } from '@/entities/shared-post';
import { PostPhoto, ago, useReceivedLetters, usePeople } from '@/features/family';
import { useMyParentName } from '@/features/parent-clone';
import { useFamilyRecipeList } from '@/features/knowledge';
import { cn } from '@/shared/lib/cn';
import { withGa } from '@/shared/lib/josa';
import {
  Avatar,
  Banner,
  EmptyState,
  ErrorState,
  Hero,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Row,
  Logo,
  Screen,
  Skeleton,
  SectionTitle,
  Text,
  Tile,
  TileGrid,
} from '@/shared/ui';

import { CloneBanner } from './clone-banner';
import { ParentManage } from './parent-manage';

/* 부모님 쪽 화면. 자녀 앱과 같은 데이터를 다른 입장에서 보여줌 */
function ParentTop({ me }: { me: string }) {
  return (
    <View className="h-14 flex-row items-center bg-page px-1">
      <View className="flex-1 flex-row items-center gap-2 pl-4">
        <Logo />
        <Text variant="sub" weight="medium" tone="text3">
          · {me}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/my')}
        className="mr-2 h-10 justify-center px-2 active:opacity-70">
        <Text variant="sub" weight="semibold" tone="text2">
          자녀 화면으로
        </Text>
      </Pressable>
    </View>
  );
}

/** 부모 홈: 답장할 질문 → AI 인터뷰 → 자녀 소식 → 보낸 답장 */
export function ParentHomePage() {
  const me = useMyParentName();
  const { letters: questions } = useReceivedLetters();
  const received = useReceivedPosts();
  const { people } = usePeople();
  const news = [...(received.data ?? [])].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const showToast = useStore((s) => s.showToast);
  const { pending } = useFamilyRecipeList();
  const { approve, reject } = useFamilyRecipeActions();
  const fail = (e: Error) => showToast(e.message || '처리하지 못했어요');
  const waiting = questions.filter((q) => q.status === 'waiting');
  const answered = questions.filter((q) => q.status === 'answered');

  return (
    <Screen header={<ParentTop me={me} />} contentClassName="gap-3 pt-1">
      <CloneBanner />
      {waiting[0] ? (
        <Hero
          date={`${waiting[0].asked} · ${withGa(waiting[0].from ?? '자녀')} 물어봤어요`}
          title={waiting[0].text}
          art={<Illust name="envelope" size={120} glow />}
          cta="답장하기"
          onCta={() => router.push(`/parent/reply/${waiting[0].id}`)}
        />
      ) : (
        <EmptyState
          art="letter"
          title="답장할 질문이 없어요"
          sub={`자녀가 새로 물어보면 알림으로 알려드릴게요`}
        />
      )}
      {waiting.length > 1 && (
        <ListCard>
          {waiting.slice(1).map((q, i) => (
            <Pressable
              key={q.id}
              accessibilityRole="button"
              onPress={() => router.push(`/parent/reply/${q.id}`)}
              className={cn(
                'flex-row items-center gap-3 px-5 py-4 active:bg-inset',
                // ds-ok: 리스트 행 구분선
                i > 0 && 'border-t border-divider',
              )}>
              <View className="min-w-0 flex-1">
                <Text variant="meta" tone="text3">
                  {q.asked}
                </Text>
                <Text weight="medium" numberOfLines={1}>
                  {q.text}
                </Text>
              </View>
              <Icon name="chevronRight" size={20} className="shrink-0 text-text-off" />
            </Pressable>
          ))}
        </ListCard>
      )}

      <Banner
        icon="bookFill"
        title="우리 집 레시피 남기기"
        sub={`자녀가 장보기 · 요리 가이드에 바로 써요`}
        onPress={() => router.push('/parent/recipe')}
      />

      <SectionTitle>자녀 소식</SectionTitle>
      {received.isPending ? (
        <Skeleton variant="list" />
      ) : received.isError ? (
        <ErrorState onRetry={() => received.refetch()} />
      ) : news.length ? (
        news.slice(0, 2).map((p) => {
          const author =
            p.displayName?.trim() ||
            people.find((x) => x.memberId === p.authorMemberId)?.name ||
            '자녀';
          return (
            <View key={p.id} className="overflow-hidden rounded-card bg-card pb-5">
              <View className="flex-row items-center gap-3 px-5 pt-5">
                <Avatar name={author} size={36} />
                <View>
                  <Text weight="medium">{author}</Text>
                  <Text variant="meta" tone="text3">
                    {ago(p.createdAt)}
                  </Text>
                </View>
              </View>
              {!!p.caption && <Text className="px-5 pt-3">{p.caption}</Text>}
              <PostPhoto post={p} />
            </View>
          );
        })
      ) : (
        <EmptyState art="heart" title="아직 공유된 소식이 없어요" />
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle>승인을 기다리는 레시피</SectionTitle>
          <ListCard>
            {pending.map((r, i) => (
              <Row
                key={r.id}
                divider={i > 0}
                title={r.title}
                sub="승인하면 가족 레시피에 올라가요"
                right={
                  <View className="flex-row gap-2">
                    <MiniBtn onPress={() => reject.mutate(r.id, { onError: fail })}>거절</MiniBtn>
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
                }
              />
            ))}
          </ListCard>
        </>
      )}

      <ParentManage me={me} />

      {answered.length > 0 && (
        <>
          <SectionTitle>보낸 답장</SectionTitle>
          <TileGrid>
            {answered.map((q) => (
              <Tile
                key={q.id}
                art={<Illust name="letter" size={80} />}
                label={`To. 자녀`}
                title={q.text}
                date={q.answer ? '답장 보냄' : undefined}
                onPress={() => showToast(q.answer ?? '')}
              />
            ))}
          </TileGrid>
        </>
      )}
    </Screen>
  );
}
