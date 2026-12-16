import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { user, useStore } from '@/entities/demo';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useReceivedLetters } from '@/features/family';
import { useFamilyRecipeList } from '@/features/knowledge';
import { cn } from '@/shared/lib/cn';
import {
  Avatar,
  Banner,
  EmptyState,
  Hero,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Row,
  Logo,
  Pill,
  Screen,
  SectionTitle,
  Text,
  Tile,
  TileGrid,
} from '@/shared/ui';

import { ParentManage } from './parent-manage';

/* 부모님 쪽 화면 (데모: 아빠로 보기). 자녀 앱과 같은 데이터를 다른 입장에서 보여줌 */
const ME = '아빠';
const TOTAL = 20;

function ParentTop() {
  return (
    <View className="h-14 flex-row items-center bg-page px-1">
      <View className="flex-1 flex-row items-center gap-2 pl-4">
        <Logo />
        <Text variant="sub" weight="medium" tone="text3">
          · {ME}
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
  const { letters: questions } = useReceivedLetters();
  const posts = useStore((s) => s.posts);
  const interviewDone = useStore((s) => s.interviewDone);
  const showToast = useStore((s) => s.showToast);
  const { pending } = useFamilyRecipeList();
  const { approve, reject } = useFamilyRecipeActions();
  const fail = (e: Error) => showToast(e.message || '처리하지 못했어요');
  const waiting = questions.filter((q) => q.status === 'waiting');
  const answered = questions.filter((q) => q.status === 'answered');
  const shared = posts.filter((p) => p.mine && /아빠|가족/.test(p.audience));
  const done = interviewDone >= TOTAL;

  return (
    <Screen header={<ParentTop />} contentClassName="gap-3 pt-1">
      <Banner
        icon="sparkleFill"
        title={done ? 'AI 인터뷰를 다 했어요' : `AI 인터뷰 ${interviewDone}/${TOTAL}`}
        sub={done ? '정리된 내 프로필 확인하기' : `${TOTAL - interviewDone}개만 더 답하면 끝나요`}
        onPress={() => router.push(done ? '/parent/review' : '/parent/interview')}
      />
      {waiting[0] ? (
        <Hero
          date={`${waiting[0].asked} · ${user.name}이가 물어봤어요`}
          title={waiting[0].text}
          art={<Illust name="envelope" size={120} glow />}
          cta="답장하기"
          onCta={() => router.push(`/parent/reply/${waiting[0].id}`)}
        />
      ) : (
        <EmptyState
          art="letter"
          title="답장할 질문이 없어요"
          sub={`${user.name}이가 새로 물어보면 알림으로 알려드릴게요`}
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
        sub={`${user.name}이가 장보기 · 요리 가이드에 바로 써요`}
        onPress={() => router.push('/parent/recipe')}
      />

      <SectionTitle>{user.name}이 소식</SectionTitle>
      {shared.length ? (
        shared.slice(0, 2).map((p) => (
          <View key={p.id} className="rounded-card bg-card p-5">
            <View className="flex-row items-center gap-3">
              <Avatar name={user.name} size={36} />
              <View>
                <Text weight="medium">{user.name}</Text>
                <Text variant="meta" tone="text3">
                  {p.time}
                </Text>
              </View>
            </View>
            <Text className="mt-3">{p.text}</Text>
            {p.photo && (
              <View className="mt-4 h-40 items-center justify-center rounded-inset bg-inset">
                <Illust name={p.photo.label.includes('찌개') ? 'pot' : 'heart'} size={76} />
              </View>
            )}
            <View className="mt-4 flex-row gap-2">
              {['잘했네', '맛있겠다', '사진 더 보내'].map((r) => (
                <Pill key={r} on={false} onPress={() => showToast(`'${r}' 남겼어요`)}>
                  {r}
                </Pill>
              ))}
            </View>
          </View>
        ))
      ) : (
        <EmptyState art="heart" title="아직 공유한 소식이 없어요" />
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

      <ParentManage me={ME} />

      {answered.length > 0 && (
        <>
          <SectionTitle>보낸 답장</SectionTitle>
          <TileGrid>
            {answered.map((q) => (
              <Tile
                key={q.id}
                art={<Illust name="letter" size={80} />}
                label={`To. ${user.name}`}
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
