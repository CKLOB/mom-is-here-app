import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { interviewQs, user, useStore } from '@/entities/demo';
import { BottomCTA, Cta, Icon, Progress, Screen, StepCard, Text, TextArea } from '@/shared/ui';

const ME = '아빠';
const TOTAL = 20;

/** AI 인터뷰 이어하기: 한 번에 한 질문 · 건너뛰기 가능 */
export function ParentInterviewPage() {
  const interviewDone = useStore((s) => s.interviewDone);
  const set = useStore((s) => s.set);
  const [text, setText] = useState('');
  const done = interviewDone >= TOTAL;
  const q = interviewQs[(interviewDone - 12 + interviewQs.length) % interviewQs.length];
  const next = () => {
    set({ interviewDone: Math.min(TOTAL, interviewDone + 1) });
    setText('');
  };

  if (done)
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            <View className="gap-2">
              <Cta onPress={() => router.replace('/parent/review')}>정리된 내용 확인하기</Cta>
              <Cta tone="fill" onPress={() => set({ interviewDone: 12 })}>
                데모: 처음 상태로
              </Cta>
            </View>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title="인터뷰를 다 했어요"
          sub={`정리된 내용을 ${ME}가 먼저 확인해요.\n고치거나 지운 뒤 승인한 것만 AI에 쓰여요.`}
        />
      </Screen>
    );

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={
          <View className="h-14 flex-row items-center gap-2 px-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              className="size-11 items-center justify-center">
              <Icon name="close" size={24} />
            </Pressable>
            <View className="flex-1 flex-row items-center gap-3 pr-5">
              <Progress value={interviewDone / TOTAL} className="flex-1" />
              <Text variant="sub" weight="semibold" tone="text2">
                {interviewDone + 1}/{TOTAL}
              </Text>
            </View>
          </View>
        }
        footer={
          <BottomCTA>
            <View className="flex-row gap-2">
              <View className="w-28 shrink-0">
                <Cta tone="fill" onPress={next}>
                  건너뛰기
                </Cta>
              </View>
              <View className="flex-1">
                <Cta disabled={!text.trim()} onPress={next}>
                  다음
                </Cta>
              </View>
            </View>
          </BottomCTA>
        }>
        <StepCard art="bubble" title={q} sub={`평소 ${user.name}이에게 말하듯 써 주세요`}>
          <TextArea value={text} onChangeText={setText} placeholder="짧아도 괜찮아요" />
        </StepCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          답하기 어려운 건 건너뛰어도 돼요. 언제든 그만하고 나중에 이어서 할 수 있어요.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
