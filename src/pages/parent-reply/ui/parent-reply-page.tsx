import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useTranscribe } from '@/entities/ai-voice';
import { useStore } from '@/entities/demo';
import { useAnswerQuestion } from '@/entities/parent-question';
import { useReceivedLetters } from '@/features/family';
import { useVoiceInput, VOICE_TYPE, VoiceMicDenied } from '@/features/voice-chat';
import { withGa } from '@/shared/lib/josa';
import {
  AppBar,
  BottomCTA,
  Cta,
  Skeleton,
  EmptyState,
  MiniBtn,
  Screen,
  StepCard,
  Text,
  TextArea,
  Toggle,
} from '@/shared/ui';

import { WaveBars } from './wave-bars';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ParentReplyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const showToast = useStore((s) => s.showToast);
  const { letters: questions, isPending } = useReceivedLetters();
  const answer = useAnswerQuestion();
  const q = questions.find((x) => x.id === id);
  const [text, setText] = useState('');
  const [toFamily, setToFamily] = useState(true);
  const [listening, setListening] = useState(false);
  const input = useVoiceInput();
  const transcribe = useTranscribe();
  const listen = async () => {
    try {
      await input.start();
      setListening(true);
    } catch (e) {
      showToast(e instanceof VoiceMicDenied ? e.message : '녹음을 시작하지 못했어요');
    }
  };
  const finishListening = async () => {
    setListening(false);
    const uri = await input.stop().catch(() => null);
    if (!uri) return showToast('조금 더 길게 말해 주세요');
    try {
      const heard = (await transcribe.mutateAsync({ uri, type: VOICE_TYPE })).trim();
      if (!heard) return showToast('말소리를 알아듣지 못했어요. 다시 말해 주세요');
      setText((t) => (t.trim() ? `${t.trim()} ${heard}` : heard));
    } catch {
      showToast('말을 글로 바꾸지 못했어요. 다시 시도해 주세요');
    }
  };
  const [sent, setSent] = useState(false);

  if (isPending)
    return (
      <Screen header={<AppBar onBack={goBack} />} contentClassName="pt-4">
        <Skeleton variant="list" />
      </Screen>
    );

  if (!q)
    return (
      <Screen header={<AppBar onBack={goBack} />} contentClassName="pt-4">
        <EmptyState
          art="envelope"
          title="질문을 찾을 수 없어요"
          sub="이미 답장했거나 자녀가 질문을 지웠어요">
          <Cta tone="fill" onPress={() => router.replace('/parent')}>
            홈으로
          </Cta>
        </EmptyState>
      </Screen>
    );

  if (sent)
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            <Cta onPress={() => router.replace('/parent')}>홈으로</Cta>
          </BottomCTA>
        }>
        <StepCard
          art="letter"
          title="답장을 보냈어요"
          sub={`${withGa(q.from ?? '자녀')} 읽으면 알려드릴게요${toFamily ? '\n가족 노하우에도 저장했어요' : ''}`}
        />
      </Screen>
    );

  return (
    <>
      <Screen
        header={<AppBar title="답장하기" onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={!text.trim() || listening || answer.isPending}
              onPress={() =>
                answer.mutate(
                  { id: Number(q.id), answer: text.trim(), addToFamilyKnowledge: toFamily },
                  {
                    onSuccess: () => setSent(true),
                    onError: (e) => showToast(e.message || '답장을 보내지 못했어요'),
                  },
                )
              }>
              {answer.isPending ? '보내는 중…' : `${q.from ?? '자녀'}에게 답장 보내기`}
            </Cta>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {q.asked} · {withGa(q.from ?? '자녀')} 물어봤어요
          </Text>
          <Text variant="title" className="mt-2">
            {q.text}
          </Text>
        </View>
        <View className="mt-3 rounded-card bg-card px-5 pb-4 pt-4">
          {listening ? (
            <View
              className="h-[168px] items-center justify-center gap-3"
              accessibilityLiveRegion="polite">
              <View className="h-8 flex-row items-end gap-1">
                <WaveBars heights={[14, 26, 18, 30, 12]} />
              </View>
              <Text weight="medium" className="text-center">
                듣고 있어요
              </Text>
              <Text variant="sub" tone="text3" className="text-center">
                다 말하면 아래 버튼을 눌러 주세요
              </Text>
            </View>
          ) : (
            <TextArea
              value={text}
              onChangeText={setText}
              placeholder="편하게 써 주세요. 맞춤법은 신경 안 써도 돼요"
              className="h-[168px]"
            />
          )}
          <View className="mt-3 flex-row items-center justify-between">
            <Text variant="meta" tone="text3">
              {text.length}자
            </Text>
            <MiniBtn
              active={listening}
              icon={listening ? 'squareFill' : 'microphone'}
              onPress={() => {
                if (transcribe.isPending) return;
                void (listening ? finishListening() : listen());
              }}>
              {transcribe.isPending ? '글로 바꾸는 중' : listening ? '다 말했어요' : '말로 답하기'}
            </MiniBtn>
          </View>
        </View>
        <View className="mt-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="flex-1">
            <Text weight="medium">가족 노하우로도 저장</Text>
            <Text variant="sub" tone="text3">
              저장하면 엄빠 AI가 이 답을 근거로 써요
            </Text>
          </View>
          <Toggle
            label="가족 노하우로도 저장"
            on={toFamily}
            onChange={() => setToFamily(!toFamily)}
          />
        </View>
      </Screen>
    </>
  );
}
