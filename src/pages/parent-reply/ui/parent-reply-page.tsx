import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useTranscribe } from '@/entities/ai-voice';
import { useStore } from '@/entities/demo';
import { useAnswerQuestion } from '@/entities/parent-question';
import { useReceivedLetters } from '@/features/family';
import { ApiError } from '@/shared/api';
import { useVoiceInput, VOICE_TYPE, VoiceMicDenied } from '@/features/voice-chat';
import { useT } from '@/shared/lib/i18n';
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
  WaveBars,
} from '@/shared/ui';

import { messages } from './messages';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ParentReplyPage() {
  const t = useT(messages);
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
      showToast(e instanceof VoiceMicDenied ? e.message : t.recStartFailed);
    }
  };
  const finishListening = async () => {
    setListening(false);
    const uri = await input.stop().catch(() => null);
    if (!uri) return showToast(t.tooShort);
    try {
      const heard = (await transcribe.mutateAsync({ uri, type: VOICE_TYPE })).trim();
      if (!heard) return showToast(t.notHeard);
      setText((t) => (t.trim() ? `${t.trim()} ${heard}` : heard));
    } catch {
      showToast(t.transcribeFailed);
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
        <EmptyState art="envelope" title={t.notFoundTitle} sub={t.notFoundSub}>
          <Cta tone="fill" onPress={() => router.replace('/parent')}>
            {t.home}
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
            <Cta onPress={() => router.replace('/parent')}>{t.home}</Cta>
          </BottomCTA>
        }>
        <StepCard art="letter" title={t.sentTitle} sub={t.sentSub(q.from ?? t.child, toFamily)} />
      </Screen>
    );

  if (q.status === 'answered' && (answer.isIdle || answer.isError))
    return (
      <Screen header={<AppBar title={t.sentReply} onBack={goBack} />}>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {t.question(q.from ?? t.child)}
          </Text>
          <Text variant="title" className="mt-2">
            {q.text}
          </Text>
          <View className="mt-4 rounded-inset bg-inset p-4">
            <Text>{q.answer}</Text>
            <Text variant="meta" tone="text3" className="mt-2">
              {t.repliedAt(q.asked)}
            </Text>
          </View>
        </View>
      </Screen>
    );

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={!text.trim() || listening || answer.isPending}
              onPress={() =>
                answer.mutate(
                  { id: Number(q.id), answer: text.trim(), addToFamilyKnowledge: toFamily },
                  {
                    onSuccess: () => setSent(true),
                    onError: (e) =>
                      showToast(
                        e instanceof ApiError && e.status === 404
                          ? t.deletedWhileWriting
                          : e.message || t.sendFailed,
                      ),
                  },
                )
              }>
              {answer.isPending ? t.sending : t.sendTo(q.from ?? t.child)}
            </Cta>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {t.asked(q.asked, q.from ?? t.child)}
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
                {t.listening}
              </Text>
              <Text variant="sub" tone="text3" className="text-center">
                {t.listeningSub}
              </Text>
            </View>
          ) : (
            <TextArea
              value={text}
              onChangeText={setText}
              placeholder={t.placeholder}
              className="h-[168px]"
            />
          )}
          <View className="mt-3 flex-row items-center justify-between">
            <Text variant="meta" tone="text3">
              {t.chars(text.length)}
            </Text>
            <MiniBtn
              active={listening}
              icon={listening ? 'squareFill' : 'microphone'}
              onPress={() => {
                if (transcribe.isPending) return;
                void (listening ? finishListening() : listen());
              }}>
              {transcribe.isPending ? t.transcribing : listening ? t.doneTalking : t.talk}
            </MiniBtn>
          </View>
        </View>
        <View className="mt-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="flex-1">
            <Text weight="medium">{t.saveFamily}</Text>
            <Text variant="sub" tone="text3">
              {t.saveFamilySub}
            </Text>
          </View>
          <Toggle label={t.saveFamily} on={toFamily} onChange={() => setToFamily(!toFamily)} />
        </View>
      </Screen>
    </>
  );
}
