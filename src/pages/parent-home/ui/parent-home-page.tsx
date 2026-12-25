import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useReceivedPosts } from '@/entities/shared-post';
import { useMyVoice } from '@/entities/voice-clone';
import {
  PostPhoto,
  ReportPostButton,
  ReportPostSheet,
  ago,
  useReceivedLetters,
  usePeople,
} from '@/features/family';
import { useMyParentName } from '@/features/parent-clone';
import { useFamilyRecipeList } from '@/features/knowledge';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useMyMemberId } from '@/shared/lib/member-id';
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
import { messages } from './messages';
import { ParentManage } from './parent-manage';

function ParentTop({ me }: { me: string }) {
  const t = useT(messages).home;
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
          {t.toChild}
        </Text>
      </Pressable>
    </View>
  );
}

export function ParentHomePage() {
  const t = useT(messages).home;
  const me = useMyParentName();
  const myId = useMyMemberId();
  const { letters: questions } = useReceivedLetters();
  const received = useReceivedPosts();
  const [reportId, setReportId] = useState<number | null>(null);
  const { people } = usePeople();
  const news = [...(received.data ?? [])].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const showToast = useStore((s) => s.showToast);
  const { pending } = useFamilyRecipeList();
  const { approve, reject } = useFamilyRecipeActions();
  const fail = (e: Error) => showToast(e.message || t.failed);
  const waiting = questions.filter((q) => q.status === 'waiting');
  const answered = questions.filter((q) => q.status === 'answered');
  const voice = useMyVoice();
  const needsVoice = voice.isSuccess && !voice.data?.registered;

  return (
    <Screen header={<ParentTop me={me} />} contentClassName="gap-3 pt-1">
      <CloneBanner />
      {needsVoice && (
        <Banner
          icon="microphone"
          title={t.voiceTitle}
          sub={t.voiceSub}
          onPress={() => router.push('/parent/voice')}
        />
      )}
      {waiting[0] ? (
        <Hero
          date={t.asked(waiting[0].asked, waiting[0].from ?? t.child)}
          title={waiting[0].text}
          art={<Illust name="envelope" size={120} glow />}
          cta={t.reply}
          onCta={() => router.push(`/parent/reply/${waiting[0].id}`)}
        />
      ) : (
        <EmptyState art="letter" title={t.emptyTitle} sub={t.emptySub} />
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
        title={t.recipeTitle}
        sub={t.recipeSub}
        onPress={() => router.push('/parent/recipe')}
      />

      <SectionTitle>{t.news}</SectionTitle>
      {received.isPending ? (
        <Skeleton variant="list" />
      ) : received.isError ? (
        <ErrorState onRetry={() => received.refetch()} />
      ) : news.length ? (
        news.slice(0, 2).map((p) => {
          const author =
            p.displayName?.trim() ||
            people.find((x) => x.memberId === p.authorMemberId)?.name ||
            t.child;
          return (
            <View key={p.id} className="overflow-hidden rounded-card bg-card pb-5">
              <View className="flex-row items-center gap-3 px-5 pt-5">
                <Avatar name={author} size={36} />
                <View className="flex-1">
                  <Text weight="medium">{author}</Text>
                  <Text variant="meta" tone="text3">
                    {ago(p.createdAt)}
                  </Text>
                </View>
                <ReportPostButton onPress={() => setReportId(p.id)} />
              </View>
              {!!p.caption && <Text className="px-5 pt-3">{p.caption}</Text>}
              <PostPhoto post={p} />
            </View>
          );
        })
      ) : (
        <EmptyState art="heart" title={t.newsEmpty} />
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle>{t.pendingRecipes}</SectionTitle>
          <ListCard>
            {pending.map((r, i) => {
              const canReview = myId !== null && r.authorMemberId !== myId;
              return (
                <Row
                  key={r.id}
                  divider={i > 0}
                  title={r.title}
                  sub={canReview ? t.pendingSub : t.pendingMine}
                  right={
                    canReview ? (
                      <View className="flex-row gap-2">
                        <MiniBtn
                          onPress={() =>
                            reject.mutate({ id: r.id, version: r.version }, { onError: fail })
                          }>
                          {t.reject}
                        </MiniBtn>
                        <MiniBtn
                          onPress={() =>
                            approve.mutate(
                              { id: r.id, version: r.version },
                              {
                                onSuccess: () => showToast(t.approved),
                                onError: fail,
                              },
                            )
                          }>
                          {t.approve}
                        </MiniBtn>
                      </View>
                    ) : (
                      <Text variant="sub" weight="medium" tone="text3">
                        {t.waiting}
                      </Text>
                    )
                  }
                />
              );
            })}
          </ListCard>
        </>
      )}

      <ParentManage me={me} />

      {answered.length > 0 && (
        <>
          <SectionTitle>{t.sent}</SectionTitle>
          <TileGrid>
            {answered.map((q) => (
              <Tile
                key={q.id}
                art={<Illust name="letter" size={80} />}
                label={t.toLabel}
                title={q.text}
                date={q.answer ? t.replied : undefined}
                onPress={() => router.push(`/parent/reply/${q.id}`)}
              />
            ))}
          </TileGrid>
        </>
      )}
      <ReportPostSheet postId={reportId} onClose={() => setReportId(null)} />
    </Screen>
  );
}
