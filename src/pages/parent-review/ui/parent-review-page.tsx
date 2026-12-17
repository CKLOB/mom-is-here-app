import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  useApproveProfile,
  useCloneProfile,
  useReleaseClone,
  type CloneCategory,
  type ProfileItem,
} from '@/entities/clone';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  StepCard,
  Text,
  Toggle,
} from '@/shared/ui';

const CATEGORY: Record<CloneCategory, string> = {
  LIFESTYLE: '생활 방식',
  ADVICE: '자주 하는 조언',
  EXPRESSION: '말투 · 표현',
};
const ORDER: CloneCategory[] = ['LIFESTYLE', 'ADVICE', 'EXPRESSION'];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

function Items({
  items,
  isOn,
  onToggle,
}: {
  items: ProfileItem[];
  isOn: (id: number) => boolean;
  onToggle?: (id: number) => void;
}) {
  return (
    <>
      {ORDER.map((cat) => {
        const list = items.filter((i) => i.category === cat);
        if (list.length === 0) return null;
        return (
          <View key={cat}>
            <SectionTitle>{CATEGORY[cat]}</SectionTitle>
            <ListCard>
              {list.map((it, i) => (
                <View
                  key={it.id}
                  className={cn(
                    'flex-row items-center gap-3 py-3 pl-5 pr-3',
                    // ds-ok: 리스트 행 구분선
                    i > 0 && 'border-t border-divider',
                  )}>
                  <View className="min-w-0 flex-1">
                    <Text
                      tone={isOn(it.id) ? 'text1' : 'textOff'}
                      className={cn(!isOn(it.id) && 'line-through')}>
                      “{it.quote}”
                    </Text>
                    <Text variant="meta" tone="text3" className="mt-1">
                      AI 요약 · {it.aiSummary}
                    </Text>
                  </View>
                  {onToggle && (
                    <Toggle
                      label={`${it.quote} 사용`}
                      on={isOn(it.id)}
                      onChange={() => onToggle(it.id)}
                    />
                  )}
                </View>
              ))}
            </ListCard>
          </View>
        );
      })}
    </>
  );
}

/** AI가 인터뷰로 정리한 프로필을 부모가 직접 검토·승인 */
export function ParentReviewPage() {
  const showToast = useStore((s) => s.showToast);
  const { clone, isPending } = useParentClone();
  const reviewing = clone?.status === 'REVIEWING';
  const active = clone?.status === 'ACTIVE';
  const profile = useCloneProfile(clone?.id, reviewing || active);
  const approve = useApproveProfile(clone?.id ?? 0);
  const release = useReleaseClone();
  // 끈 항목 id. 처음에는 모두 켜 둔다
  const [off, setOff] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);

  const fail = (e: unknown) =>
    showToast(e instanceof Error && e.message ? e.message : '처리하지 못했어요');

  const body = () => {
    if (isPending || (clone && (reviewing || active) && profile.isPending))
      return <Skeleton variant="list" />;
    if (!clone || clone.status === 'RELEASED')
      return (
        <EmptyState
          art="list"
          title="검토할 프로필이 없어요"
          sub="자녀가 클론을 요청하고 인터뷰를 마치면 여기서 확인해요">
          <Cta tone="fill" onPress={goBack}>
            돌아가기
          </Cta>
        </EmptyState>
      );
    if (!reviewing && !active)
      return (
        <EmptyState
          art="bubble"
          title="인터뷰를 먼저 마쳐 주세요"
          sub="답한 내용을 AI가 정리하면 여기서 확인해요">
          <Cta onPress={() => router.replace('/parent/interview')}>인터뷰 하러 가기</Cta>
        </EmptyState>
      );
    if (profile.isError) return <ErrorState onRetry={() => profile.refetch()} />;

    const data = profile.data;
    if (active)
      return (
        <>
          <StepCard
            art="list"
            title="이 내용으로 AI가 답해요"
            sub="내가 승인한 것만 쓰이고 있어요. 바꾸고 싶으면 클론을 해제해요."
          />
          <Items items={data?.approvedItems ?? []} isOn={() => true} />
        </>
      );
    const drafts = data?.draftItems ?? [];
    return (
      <>
        <StepCard
          art="list"
          title="인터뷰로 이렇게 정리했어요"
          sub="켜 둔 것만 AI가 써요. 승인하기 전에는 아무것도 쓰이지 않아요."
        />
        {drafts.length === 0 ? (
          <Note className="mt-3">
            정리할 내용이 없어요. 인터뷰에 몇 가지 더 답한 뒤 다시 정리해 보세요.
          </Note>
        ) : (
          <>
            <Items
              items={drafts}
              isOn={(id) => !off.includes(id)}
              onToggle={(id) =>
                setOff(off.includes(id) ? off.filter((x) => x !== id) : [...off, id])
              }
            />
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              따옴표 안은 내가 직접 쓴 말이고, AI 요약은 AI가 쓴 거예요.
            </Text>
          </>
        )}
      </>
    );
  };

  const drafts = profile.data?.draftItems ?? [];
  const chosen = drafts.filter((d) => !off.includes(d.id)).map((d) => d.id);

  return (
    <>
      <Screen
        header={<AppBar title="AI 프로필 검토" onBack={goBack} />}
        footer={
          reviewing && drafts.length > 0 ? (
            <BottomCTA>
              <Cta
                disabled={chosen.length === 0 || approve.isPending}
                onPress={() =>
                  approve.mutate(chosen, {
                    onSuccess: () => {
                      showToast('승인했어요. 이제 엄빠 AI가 이 내용으로 답해요');
                      router.replace('/parent');
                    },
                    onError: fail,
                  })
                }>
                {chosen.length === 0 ? '하나 이상 켜 주세요' : `${chosen.length}개 승인하기`}
              </Cta>
            </BottomCTA>
          ) : active ? (
            <BottomCTA>
              <Cta tone="danger" onPress={() => setAsking(true)}>
                클론 해제하기
              </Cta>
            </BottomCTA>
          ) : undefined
        }>
        {body()}
      </Screen>
      <Sheet visible={asking} onClose={() => setAsking(false)}>
        <Text variant="head">AI 클론을 해제할까요?</Text>
        <View className="mt-3 gap-1.5">
          <Text variant="sub" tone="text2">
            · 인터뷰 답변과 승인한 프로필이 모두 지워져요
          </Text>
          <Text variant="sub" tone="text2">
            · 이후 AI 답변은 기본 엄빠 AI로 바뀌어요
          </Text>
        </View>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setAsking(false)}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              disabled={release.isPending}
              onPress={() =>
                clone &&
                release.mutate(clone.id, {
                  onSuccess: () => {
                    setAsking(false);
                    showToast('클론을 해제했어요');
                    router.replace('/parent');
                  },
                  onError: fail,
                })
              }>
              해제하기
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
