import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAnswerInterview, useGenerateProfile, useInterview } from '@/entities/clone';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import {
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  Icon,
  Progress,
  Screen,
  Skeleton,
  StepCard,
  Text,
  TextArea,
} from '@/shared/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** AI 인터뷰 이어하기: 한 번에 한 질문 · 건너뛰기 가능 */
export function ParentInterviewPage() {
  const showToast = useStore((s) => s.showToast);
  const { clone, isPending } = useParentClone();
  const interview = useInterview(clone?.id);
  const answer = useAnswerInterview(clone?.id ?? 0);
  const generate = useGenerateProfile(clone?.id ?? 0);
  const [text, setText] = useState('');
  // 이번에 건너뛴 질문 번호. 서버에는 남기지 않아서 다시 들어오면 다시 물어본다
  const [skipped, setSkipped] = useState<number[]>([]);

  if (isPending || (clone && interview.isPending))
    return (
      <Screen header={<View className="h-14" />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (!clone || clone.status === 'RELEASED')
    return (
      <Screen header={<View className="h-14" />} contentClassName="pt-14">
        <EmptyState
          art="bubble"
          title="진행 중인 AI 클론이 없어요"
          sub="자녀가 클론을 요청하면 여기서 인터뷰를 시작해요">
          <Cta tone="fill" onPress={goBack}>
            돌아가기
          </Cta>
        </EmptyState>
      </Screen>
    );
  if (clone.status === 'INVITED')
    return (
      <Screen header={<View className="h-14" />} contentClassName="pt-14">
        <EmptyState
          art="bubble"
          title="먼저 동의해 주세요"
          sub="홈의 안내에서 AI 클론에 동의하면 인터뷰를 시작할 수 있어요">
          <Cta tone="fill" onPress={goBack}>
            돌아가기
          </Cta>
        </EmptyState>
      </Screen>
    );
  if (interview.isError)
    return (
      <Screen header={<View className="h-14" />}>
        <ErrorState onRetry={() => interview.refetch()} />
      </Screen>
    );

  const questions = interview.data?.questions ?? [];
  const total = questions.length;
  const answered = questions.filter((q) => q.answer).length;
  const q = questions.find((x) => !x.answer && !skipped.includes(x.no));
  const needsProfile = clone.status === 'CONSENTED' || clone.status === 'INTERVIEWING';

  const send = async () => {
    if (!q) return;
    try {
      await answer.mutateAsync({ no: q.no, answer: text.trim() });
      setText('');
    } catch (e) {
      showToast(e instanceof Error && e.message ? e.message : '저장하지 못했어요');
    }
  };

  const finish = async () => {
    try {
      // 이미 검토 단계면 새로 만들지 않고 이어서 본다
      if (needsProfile) await generate.mutateAsync();
      router.replace('/parent/review');
    } catch (e) {
      showToast(e instanceof Error && e.message ? e.message : '정리하지 못했어요');
    }
  };

  if (!q)
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            <View className="gap-2">
              <Cta
                disabled={generate.isPending || (needsProfile && answered === 0)}
                onPress={finish}>
                {needsProfile ? '정리된 내용 만들기' : '정리된 내용 확인하기'}
              </Cta>
              {skipped.length > 0 && (
                <Cta tone="fill" onPress={() => setSkipped([])}>
                  건너뛴 질문 다시 보기
                </Cta>
              )}
            </View>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title={answered >= total ? '인터뷰를 다 했어요' : '답한 만큼 정리해 볼까요'}
          sub={
            answered === 0
              ? '한 가지라도 답해야 정리할 수 있어요.\n건너뛴 질문을 다시 볼 수 있어요.'
              : `정리된 내용을 먼저 확인해요.\n승인한 것만 AI에 쓰여요.`
          }
        />
      </Screen>
    );

  return (
    <Screen
      header={
        <View className="h-14 flex-row items-center gap-2 px-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            onPress={goBack}
            className="size-11 items-center justify-center">
            <Icon name="close" size={24} />
          </Pressable>
          <View className="flex-1 flex-row items-center gap-3 pr-5">
            <Progress value={total ? answered / total : 0} className="flex-1" />
            <Text variant="sub" weight="semibold" tone="text2">
              {Math.min(answered + 1, total)}/{total}
            </Text>
          </View>
        </View>
      }
      footer={
        <BottomCTA>
          <View className="flex-row gap-2">
            <View className="w-28 shrink-0">
              <Cta
                tone="fill"
                onPress={() => {
                  setSkipped([...skipped, q.no]);
                  setText('');
                }}>
                건너뛰기
              </Cta>
            </View>
            <View className="flex-1">
              <Cta disabled={!text.trim() || answer.isPending} onPress={send}>
                다음
              </Cta>
            </View>
          </View>
        </BottomCTA>
      }>
      <StepCard art="bubble" title={q.question} sub="평소 자녀에게 말하듯 써 주세요">
        <TextArea value={text} onChangeText={setText} placeholder="짧아도 괜찮아요" />
      </StepCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        답하기 어려운 건 건너뛰어도 돼요. 언제든 그만하고 나중에 이어서 할 수 있어요.
      </Text>
    </Screen>
  );
}
