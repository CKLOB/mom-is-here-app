import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Vibration, View } from 'react-native';

import { PersonaAvatar, usePersonas } from '@/entities/ai-persona';
import { parentName, useClones } from '@/entities/clone';
import { useStore } from '@/entities/demo';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  ROUTINE_CATEGORIES,
  cycleLabel,
  type RoutineCategory,
} from '@/entities/routine';
import {
  TASK_NAME_MAX,
  useAiCall,
  type Persona,
  type StartAiCallBody,
  type TaskCandidate,
} from '@/features/ai-call';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Cta,
  ErrorState,
  Field,
  ListCard,
  MiniBtn,
  Note,
  Pill,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  StepCard,
  Text,
} from '@/shared/ui';

import { PhoneBackdrop, PhoneButton, PhoneText } from './phone-call';

const PERSONAS: readonly [Persona, string][] = [
  ['MOM', 'AI 엄마'],
  ['DAD', 'AI 아빠'],
];

type Target = {
  key: string;
  label: string;
  body: StartAiCallBody;
  personaId?: number;
};

type TaskDraft = {
  index: number;
  hint?: string | null;
  name: string;
  category: RoutineCategory;
  cycle: number;
};

const draftFrom = (index: number, c: TaskCandidate): TaskDraft => ({
  index,
  hint: c.dueHint,
  name: c.title.slice(0, TASK_NAME_MAX),
  category: 'OTHER',
  cycle: DEFAULT_CYCLE_DAYS,
});

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const RING_MS = 30_000;
const RING_PATTERN = [0, 800, 1200];

const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function AiCallPage() {
  const call = useAiCall();
  const showToast = useStore((s) => s.showToast);
  const params = useLocalSearchParams<{ target?: string; checkInCallId?: string }>();
  const clones = useClones().data;
  const myPersonas = usePersonas().data;
  const targets: Target[] = [
    ...PERSONAS.map(([k, l]) => ({ key: k, label: l, body: { persona: k } })),
    ...(clones ?? [])
      .filter((c) => c.status === 'ACTIVE')
      .map((c) => ({
        key: `clone-${c.id}`,
        label: `${parentName(c.parentLabel)} 클론`,
        body: { persona: c.parentLabel, cloneId: c.id, voiceOwnerId: c.parentMemberId },
      })),
    ...(myPersonas ?? []).map((p) => ({
      key: `persona-${p.id}`,
      label: p.name,
      body: { persona: 'MOM' as Persona, personaId: p.id },
      personaId: p.id,
    })),
  ];
  const [picked, setPicked] = useState<string | null>(null);
  const wanted = params.target
    ? targets.find((t) => t.key.startsWith(params.target as string))?.key
    : undefined;
  const target = targets.find((t) => t.key === (picked ?? wanted)) ?? targets[0];
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const edit = (p: Partial<TaskDraft>) => setDraft((d) => (d ? { ...d, ...p } : d));

  const register = async () => {
    if (!draft || saving) return;
    const name = draft.name.trim();
    setSaving(true);
    try {
      await call.registerTask(draft.index, {
        name,
        category: draft.category,
        initialCycleDays: draft.cycle,
      });
      showToast(`'${name}' 루틴을 만들었어요 · ${cycleLabel(draft.cycle)}`);
      setDraft(null);
    } catch {
      showToast('등록하지 못했어요. 다시 시도해 주세요');
    } finally {
      setSaving(false);
    }
  };
  const parsedCheckIn = Number(params.checkInCallId);
  const checkInCallId = Number.isInteger(parsedCheckIn) && parsedCheckIn > 0 ? parsedCheckIn : 0;
  const withCheckIn = (b: StartAiCallBody): StartAiCallBody =>
    checkInCallId ? { ...b, checkInCallId } : b;
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!checkInCallId || autoStarted.current || call.phase !== 'idle') return;
    autoStarted.current = true;
    void call.start(withCheckIn(target.body));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkInCallId]);
  const label = target.label;
  const chosenPersona = myPersonas?.find((p) => p.id === target.personaId);
  const [ringing, setRinging] = useState(false);
  useEffect(() => {
    if (!ringing) return;
    Vibration.vibrate(RING_PATTERN, true);
    const timer = setTimeout(() => {
      setRinging(false);
      showToast('전화를 받지 않았어요');
    }, RING_MS);
    return () => {
      clearTimeout(timer);
      Vibration.cancel();
    };
  }, [ringing, showToast]);
  const answer = () => {
    setRinging(false);
    void call.start(withCheckIn(target.body));
  };
  const startedAt = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const live = call.phase === 'live';
  useEffect(() => {
    if (!live) return;
    startedAt.current = Date.now();
    const tick = setInterval(() => {
      setElapsed(Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000));
    }, 1000);
    return () => {
      clearInterval(tick);
      setElapsed(0);
    };
  }, [live]);
  const inCall = ringing || call.phase === 'connecting' || live || call.phase === 'ending';
  const ringingIdle = ringing && call.phase === 'idle';
  const endCall = call.end;
  useEffect(() => {
    if (!inCall) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ringingIdle) setRinging(false);
      else if (live) endCall();
      return true;
    });
    return () => sub.remove();
  }, [inCall, ringingIdle, live, endCall]);
  const lock = <Stack.Screen options={{ gestureEnabled: !inCall }} />;
  const avatar = chosenPersona ? (
    <PersonaAvatar persona={chosenPersona} size={180} />
  ) : (
    <Avatar name={label} size={180} ai />
  );

  const header = <AppBar title="AI 엄빠 통화" onBack={goBack} />;

  if (ringing && call.phase === 'idle')
    return (
      <PhoneBackdrop>
        {lock}
        <View accessibilityLiveRegion="polite" className="items-center gap-1">
          <PhoneText size="sub" soft>
            엄마왔다 음성 통화
          </PhoneText>
          <PhoneText size="name">{label}</PhoneText>
        </View>
        <View className="flex-1 items-center justify-center">{avatar}</View>
        <View className="flex-row justify-between px-6">
          <PhoneButton
            icon="phoneFill"
            hangUp
            label="거절"
            tone="decline"
            onPress={() => setRinging(false)}
          />
          <PhoneButton icon="phoneFill" label="응답" tone="accept" onPress={answer} />
        </View>
      </PhoneBackdrop>
    );

  if (call.phase === 'idle')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta icon="phoneFill" onPress={() => setRinging(true)}>
              {`${label}에게 전화하기`}
            </Cta>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title="AI 엄빠와 통화해요"
          sub="물어보고 싶은 걸 말로 편하게 이야기해요. 통화는 녹음하지 않아요.">
          <View className="flex-row flex-wrap gap-2">
            {targets.map((t) => (
              <Pill
                key={t.key}
                on={target.key === t.key}
                onPress={() => setPicked(t.key)}
                size="md">
                {t.label}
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
          onRetry={call.retryable ? () => call.start(withCheckIn(target.body)) : call.reset}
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
                        <MiniBtn onPress={() => setDraft(draftFrom(i, c))}>등록</MiniBtn>
                      )
                    }
                  />
                );
              })}
            </ListCard>
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              확인한 작업만 등록해요. 분야와 주기는 등록할 때 골라요.
            </Text>
          </>
        )}
        <Sheet visible={!!draft} onClose={() => !saving && setDraft(null)}>
          {draft && (
            <>
              <Text variant="head">생활 작업으로 등록해요</Text>
              <Text variant="sub" tone="text2" className="mt-1.5">
                {draft.hint
                  ? `AI가 통화에서 제안한 작업이에요 · ${draft.hint}`
                  : 'AI가 통화에서 제안한 작업이에요. 확인하고 등록해 주세요.'}
              </Text>
              <View className="mt-5">
                <Field
                  label="무엇을 할까요?"
                  value={draft.name}
                  onChangeText={(name) => edit({ name })}
                  maxLength={TASK_NAME_MAX}
                />
              </View>
              <Text variant="meta" tone="text3" className="mt-5">
                분야
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {ROUTINE_CATEGORIES.map(([k, l]) => (
                  <Pill
                    key={k}
                    size="md"
                    on={draft.category === k}
                    onPress={() => edit({ category: k })}>
                    {l}
                  </Pill>
                ))}
              </View>
              <Text variant="meta" tone="text3" className="mt-5">
                얼마나 자주?
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {CYCLE_DAYS.map((d) => (
                  <Pill key={d} size="md" on={draft.cycle === d} onPress={() => edit({ cycle: d })}>
                    {cycleLabel(d)}
                  </Pill>
                ))}
              </View>
              <Cta
                className="mt-6"
                disabled={!draft.name.trim() || saving}
                onPress={() => void register()}>
                등록하기
              </Cta>
            </>
          )}
        </Sheet>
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
    <PhoneBackdrop>
      {lock}
      <View accessibilityLiveRegion="polite" className="items-center gap-1">
        <PhoneText size="sub" soft>
          {live ? clock(elapsed) : status}
        </PhoneText>
        <PhoneText size="name">{label}</PhoneText>
        {live && (
          <PhoneText size="sub" soft>
            {status}
          </PhoneText>
        )}
      </View>
      <View className="flex-1 items-center justify-center gap-6 px-6">
        {avatar}
        {!!call.notice && (
          <PhoneText size="sub" soft>
            {call.notice}
          </PhoneText>
        )}
      </View>
      <View className="gap-7 px-6">
        <View className="flex-row justify-between">
          <PhoneButton
            icon="speakerWave"
            label="스피커"
            on={call.speaker}
            disabled={!live}
            onPress={call.toggleSpeaker}
          />
          <PhoneButton
            icon="microphoneSlash"
            label="소리 끔"
            on={call.muted}
            disabled={!live}
            onPress={call.toggleMute}
          />
          <PhoneButton
            icon="squareFill"
            label="말 멈추기"
            disabled={!live}
            onPress={call.interrupt}
          />
        </View>
        <View className="items-center">
          <PhoneButton
            icon="phoneFill"
            hangUp
            label="종료"
            tone="decline"
            disabled={call.phase === 'ending'}
            onPress={live ? call.end : goBack}
          />
        </View>
      </View>
    </PhoneBackdrop>
  );
}
