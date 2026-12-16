import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useAiCall, type Persona } from '@/features/ai-call';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Cta,
  ErrorState,
  ListCard,
  MiniBtn,
  Note,
  Pill,
  Row,
  Screen,
  SectionTitle,
  StepCard,
  Text,
} from '@/shared/ui';

const PERSONAS: readonly [Persona, string][] = [
  ['MOM', 'AI 엄마'],
  ['DAD', 'AI 아빠'],
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/* AI 엄빠 통화 (AI-06): 엄마·아빠 선택 → 연결 → 통화(음소거·발화 중단·종료) → 요약과 작업 후보 확인 */
export function AiCallPage() {
  const call = useAiCall();
  const showToast = useStore((s) => s.showToast);
  const [persona, setPersona] = useState<Persona>('MOM');
  const label = PERSONAS.find(([k]) => k === persona)![1];

  const header = <AppBar title="AI 엄빠 통화" onBack={goBack} />;

  if (call.phase === 'idle')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta icon="phoneFill" onPress={() => call.start(persona)}>
              {`${label}에게 전화하기`}
            </Cta>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title="AI 엄빠와 통화해요"
          sub="물어보고 싶은 걸 말로 편하게 이야기해요. 통화는 녹음하지 않아요.">
          <View className="flex-row gap-2">
            {PERSONAS.map(([k, l]) => (
              <Pill key={k} on={persona === k} onPress={() => setPersona(k)} size="md">
                {l}
              </Pill>
            ))}
          </View>
        </StepCard>
        <Note className="mt-3">
          AI가 말하는 통화예요. 실제 부모님이 아니고, 건강·안전 판단은 대신해 주지 않아요.
        </Note>
      </Screen>
    );

  if (call.phase === 'failed')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta tone="fill" onPress={goBack}>
              나가기
            </Cta>
          </BottomCTA>
        }>
        <ErrorState
          title="통화를 이어가지 못했어요"
          sub={call.error ?? undefined}
          onRetry={call.retryable ? () => call.start(persona) : call.reset}
        />
      </Screen>
    );

  if (call.phase === 'summary')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta onPress={goBack}>끝내기</Cta>
          </BottomCTA>
        }>
        {call.endedByLimit && (
          <Note className="mb-3">최대 통화 시간이 되어 AI가 통화를 마무리했어요.</Note>
        )}
        <StepCard
          art="list"
          title="통화가 끝났어요"
          sub={call.summary || '요약할 내용이 없어요.'}
        />
        {call.candidates.length > 0 && (
          <>
            <SectionTitle>생활 작업으로 등록할까요?</SectionTitle>
            <ListCard>
              {call.candidates.map((c, i) => {
                const done = call.registered.includes(i);
                return (
                  <Row
                    key={`${c.title}-${i}`}
                    divider={i > 0}
                    title={c.title}
                    sub={c.dueHint ?? undefined}
                    right={
                      done ? (
                        <Text variant="sub" tone="text3">
                          등록했어요
                        </Text>
                      ) : (
                        <MiniBtn
                          onPress={() =>
                            call
                              .registerTask(i, c)
                              .catch(() => showToast('등록하지 못했어요. 다시 시도해 주세요'))
                          }>
                          등록
                        </MiniBtn>
                      )
                    }
                  />
                );
              })}
            </ListCard>
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              확인한 작업만 등록해요. 주기는 7일마다로 시작하고 나중에 바꿀 수 있어요.
            </Text>
          </>
        )}
      </Screen>
    );

  const status =
    call.phase === 'connecting'
      ? '연결하는 중이에요'
      : call.phase === 'ending'
        ? '통화를 정리하는 중이에요'
        : call.muted
          ? '음소거 중이에요'
          : '듣고 있어요';

  return (
    <Screen
      header={<AppBar title={label} onBack={call.phase === 'live' ? call.end : goBack} />}
      footer={
        <BottomCTA>
          {call.phase === 'live' && (
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Cta
                  tone="fill"
                  icon={call.muted ? 'microphone' : 'microphoneSlash'}
                  onPress={call.toggleMute}>
                  {call.muted ? '음소거 해제' : '음소거'}
                </Cta>
              </View>
              <View className="flex-1">
                <Cta tone="fill" icon="squareFill" onPress={call.interrupt}>
                  말 멈추기
                </Cta>
              </View>
            </View>
          )}
          <Cta tone="danger" icon="close" disabled={call.phase !== 'live'} onPress={call.end}>
            통화 끝내기
          </Cta>
        </BottomCTA>
      }>
      <View accessibilityLiveRegion="polite">
        <StepCard art="bubble" title={label} sub={status}>
          <View className="items-center">
            <Avatar name={label} size={64} ai />
          </View>
          {!!call.notice && (
            <Note className="mt-4">
              <Text variant="sub">{call.notice}</Text>
            </Note>
          )}
        </StepCard>
      </View>
    </Screen>
  );
}
