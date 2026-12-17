import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useConsentClone, useInterview } from '@/entities/clone';
import { useUpdateConsent } from '@/entities/consent';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import { Banner, Cta, Note, Sheet, Text } from '@/shared/ui';

/** 부모 홈 맨 위: 자녀가 요청한 AI 클론의 단계에 맞춰 다음 할 일을 보여준다 */
export function CloneBanner() {
  const { clone } = useParentClone();
  const showToast = useStore((s) => s.showToast);
  const interviewing = clone?.status === 'CONSENTED' || clone?.status === 'INTERVIEWING';
  const interview = useInterview(interviewing ? clone?.id : undefined);
  const [asking, setAsking] = useState(false);
  const setConsent = useUpdateConsent();
  const accept = useConsentClone(clone?.id ?? 0);
  const busy = setConsent.isPending || accept.isPending;

  if (!clone) return null;

  const agree = async () => {
    try {
      // 서버는 부모의 CLONE 동의가 있어야 클론 동의를 받는다
      await setConsent.mutateAsync({ type: 'CLONE', agreed: true });
      await accept.mutateAsync();
      useStore.getState().set({ consents: { ...useStore.getState().consents, clone: true } });
      setAsking(false);
      showToast('동의했어요. 이제 AI 인터뷰를 시작해요');
      router.push('/parent/interview');
    } catch (e) {
      showToast(e instanceof Error && e.message ? e.message : '동의하지 못했어요');
    }
  };

  if (clone.status === 'INVITED')
    return (
      <>
        <Banner
          icon="sparkleFill"
          title="자녀가 내 AI 클론을 요청했어요"
          sub="내용을 확인하고 동의해 주세요"
          onPress={() => setAsking(true)}
        />
        <Sheet visible={asking} onClose={() => setAsking(false)}>
          <Text variant="head">AI 클론에 동의할까요?</Text>
          <View className="mt-3 gap-1.5">
            <Text variant="sub" tone="text2">
              · 인터뷰에 답한 내용으로 내 말투와 노하우를 AI가 정리해요
            </Text>
            <Text variant="sub" tone="text2">
              · 정리된 내용을 내가 직접 보고 고른 것만 AI 답변에 쓰여요
            </Text>
            <Text variant="sub" tone="text2">
              · 언제든 클론을 해제하면 답변과 프로필이 지워져요
            </Text>
          </View>
          <Note className="mt-4">동의해도 인터뷰는 원하는 만큼만 답하고 멈출 수 있어요.</Note>
          <View className="mt-6 flex-row gap-2">
            <View className="flex-1">
              <Cta tone="fill" onPress={() => setAsking(false)}>
                나중에
              </Cta>
            </View>
            <View className="flex-1">
              <Cta disabled={busy} onPress={agree}>
                동의하기
              </Cta>
            </View>
          </View>
        </Sheet>
      </>
    );

  if (clone.status === 'REVIEWING')
    return (
      <Banner
        icon="sparkleFill"
        title="AI가 정리한 내용을 확인해 주세요"
        sub="승인한 것만 AI 답변에 쓰여요"
        onPress={() => router.push('/parent/review')}
      />
    );

  if (clone.status === 'ACTIVE')
    return (
      <Banner
        icon="sparkleFill"
        title="내 AI 클론이 켜져 있어요"
        sub="승인한 내용 확인하기"
        onPress={() => router.push('/parent/review')}
      />
    );

  const questions = interview.data?.questions ?? [];
  const answered = questions.filter((q) => q.answer).length;
  return (
    <Banner
      icon="sparkleFill"
      title={questions.length ? `AI 인터뷰 ${answered}/${questions.length}` : 'AI 인터뷰'}
      sub={
        questions.length && answered >= questions.length
          ? '정리된 내용 만들기'
          : '질문에 답하면 내 말투가 AI에 담겨요'
      }
      onPress={() => router.push('/parent/interview')}
    />
  );
}
