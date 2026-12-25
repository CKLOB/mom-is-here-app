import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTranscribe } from '@/entities/ai-voice';
import { useAnswerInterview, useGenerateProfile, useInterview } from '@/entities/clone';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import { useVoiceInput, VOICE_TYPE, VoiceMicDenied } from '@/features/voice-chat';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import {
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  Icon,
  MiniBtn,
  Progress,
  Screen,
  Skeleton,
  StepCard,
  Text,
  TextArea,
  WaveBars,
} from '@/shared/ui';

import { messages } from './messages';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function ParentInterviewPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { clone, isPending } = useParentClone();
  const interview = useInterview(clone?.id);
  const answer = useAnswerInterview(clone?.id ?? 0);
  const generate = useGenerateProfile(clone?.id ?? 0);
  const [text, setText] = useState('');
  const [skipped, setSkipped] = useState<number[]>([]);
  const [listening, setListening] = useState(false);
  const input = useVoiceInput();
  const transcribe = useTranscribe();
  const append = (more: string) =>
    setText((prev) => (prev.trim() ? `${prev.trim()} ${more}` : more));

  const listen = async () => {
    try {
      if (await input.start()) setListening(true);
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
      append(heard);
    } catch {
      showToast(t.transcribeFailed);
    }
  };
  const paste = async () => {
    const copied = (await Clipboard.getStringAsync().catch(() => '')).trim();
    if (!copied) return showToast(t.pasteEmpty);
    append(copied);
  };

  if (isPending || (clone && interview.isPending))
    return (
      <Screen header={<View className="h-14" />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (!clone || clone.status === 'RELEASED')
    return (
      <Screen header={<View className="h-14" />} contentClassName="pt-14">
        <EmptyState art="bubble" title={t.noCloneTitle} sub={t.noCloneSub}>
          <Cta tone="fill" onPress={goBack}>
            {t.back}
          </Cta>
        </EmptyState>
      </Screen>
    );
  if (clone.status === 'INVITED')
    return (
      <Screen header={<View className="h-14" />} contentClassName="pt-14">
        <EmptyState art="bubble" title={t.consentFirstTitle} sub={t.consentFirstSub}>
          <Cta tone="fill" onPress={goBack}>
            {t.back}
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
  const needsProfile =
    clone.status === 'CONSENTED' ||
    clone.status === 'INTERVIEWING' ||
    (clone.status === 'ACTIVE' && questions.some((x) => x.pending));

  const send = async () => {
    if (!q) return;
    try {
      await answer.mutateAsync({ no: q.no, answer: text.trim() });
      setText('');
    } catch (e) {
      showToast(e instanceof Error && e.message ? e.message : t.saveFailed);
    }
  };

  const finish = async () => {
    try {
      if (needsProfile) await generate.mutateAsync();
      router.replace('/parent/review');
    } catch (e) {
      showToast(
        e instanceof ApiError && e.status === 409
          ? t.answersChanged
          : e instanceof Error && e.message
            ? e.message
            : t.summarizeFailed,
      );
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
                {needsProfile ? t.makeSummary : t.seeSummary}
              </Cta>
              {skipped.length > 0 && (
                <Cta tone="fill" onPress={() => setSkipped([])}>
                  {t.reviewSkipped}
                </Cta>
              )}
            </View>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title={answered >= total ? t.doneTitle : t.partialTitle}
          sub={answered === 0 ? t.noAnswerSub : t.answeredSub}
        />
      </Screen>
    );

  return (
    <Screen
      header={
        <View className="h-14 flex-row items-center gap-2 px-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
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
                disabled={transcribe.isPending}
                onPress={() => {
                  input.cancel();
                  setListening(false);
                  setSkipped([...skipped, q.no]);
                  setText('');
                }}>
                {t.skip}
              </Cta>
            </View>
            <View className="flex-1">
              <Cta
                disabled={!text.trim() || listening || transcribe.isPending || answer.isPending}
                onPress={send}>
                {t.next}
              </Cta>
            </View>
          </View>
        </BottomCTA>
      }>
      <StepCard art="bubble" title={q.question} sub={t.questionSub}>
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
        <View className="mt-3 flex-row justify-end gap-2">
          {!listening && !transcribe.isPending && (
            <MiniBtn icon="bubble" onPress={() => void paste()}>
              {t.paste}
            </MiniBtn>
          )}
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
      </StepCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.pasteNote}
      </Text>
      <Text variant="meta" tone="text3" className="mt-1 px-1">
        {t.note}
      </Text>
      <Text variant="meta" tone="text3" className="mt-1 px-1">
        {t.aiNote}
      </Text>
    </Screen>
  );
}
