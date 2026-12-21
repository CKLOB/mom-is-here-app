import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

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

const PERSONAS: readonly [Persona, string][] = [
  ['MOM', 'AI 엄마'],
  ['DAD', 'AI 아빠'],
];

/** 통화할 상대. 기본 AI, 부모 클론, 내가 만든 AI 엄마 중 하나 */
type Target = {
  key: string;
  label: string;
  body: StartAiCallBody;
  /** 통화 화면 아바타용 AI 엄마 */
  personaId?: number;
};

/** 작업 후보를 등록하기 전에 사용자가 확인·수정하는 값 */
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

/* AI 엄빠 통화 (AI-06): 엄마·아빠 선택 → 연결 → 통화(음소거·발화 중단·종료) → 요약과 작업 후보 확인 */
export function AiCallPage() {
  const call = useAiCall();
  const showToast = useStore((s) => s.showToast);
  const params = useLocalSearchParams<{ target?: string; checkInCallId?: string }>();
  const clones = useClones().data;
  const myPersonas = usePersonas().data;
  const targets: Target[] = [
    ...PERSONAS.map(([k, l]) => ({ key: k, label: l, body: { persona: k } })),
    // 승인까지 끝난 부모 클론은 그 부모가 등록한 목소리로 말한다 (없으면 서버가 기본 음성으로 바꾼다)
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
  // 엄빠 탭에서 클론이나 내 엄마와 대화하다 넘어오면 그 상대를 먼저 고른다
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
  // 안부 전화를 받아서 들어왔으면 그 요청을 함께 보내 서버가 수락으로 기록하게 한다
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

  const header = <AppBar title="AI 엄빠 통화" onBack={goBack} />;

  if (call.phase === 'idle')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta icon="phoneFill" onPress={() => call.start(withCheckIn(target.body))}>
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
            {chosenPersona ? (
              <PersonaAvatar persona={chosenPersona} size={64} />
            ) : (
              <Avatar name={label} size={64} ai />
            )}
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
