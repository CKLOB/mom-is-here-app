import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Vibration, View } from 'react-native';

import { PersonaAvatar, usePersonas } from '@/entities/ai-persona';
import type { AlarmVoice } from '@/entities/ai-voice';
import { declineCheckInCall } from '@/entities/check-in-call';
import { isUsableClone, parentName, useClones } from '@/entities/clone';
import { useStore } from '@/entities/demo';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  cycleLabel,
  useRoutineCategories,
  type RoutineCategory,
} from '@/entities/routine';
import {
  startRingtone,
  TASK_NAME_MAX,
  useAiCall,
  type Persona,
  type StartAiCallBody,
  type TaskCandidate,
} from '@/features/ai-call';
import { deviceCapabilities, runDeviceAction } from '@/features/phone-agent';
import { checkInCallNative } from '@/shared/lib/check-in-call-native';
import { tr, useT } from '@/shared/lib/i18n';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Cta,
  ErrorState,
  Field,
  LinkRow,
  ListCard,
  MiniBtn,
  Note,
  Pill,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  StepCard,
  Text,
} from '@/shared/ui';

import { messages } from './messages';
import {
  PhoneBackdrop,
  PhoneButton,
  PhoneChip,
  PhoneLink,
  PhoneTalkButton,
  PhoneText,
} from './phone-call';

const PERSONAS: readonly Persona[] = ['MOM', 'DAD'];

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
/** 안부 전화는 서버가 60초 뒤 놓친 전화로 바꾼다 */
const CHECK_IN_RING_MS = 60_000;
const RING_PATTERN = [0, 800, 1200];

const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function AiCallPage() {
  const t = useT(messages);
  const categories = useRoutineCategories();
  const params = useLocalSearchParams<{
    target?: string;
    checkInCallId?: string;
    /** 안부 전화를 건 사람 (푸시의 callerName, 예: 아빠) */
    callerName?: string;
    /** 앱을 보고 있을 때 온 안부 전화: 바로 잇지 않고 벨을 울린다 */
    ring?: string;
  }>();
  const parsedCheckIn = Number(params.checkInCallId);
  const checkInCallId = Number.isInteger(parsedCheckIn) && parsedCheckIn > 0 ? parsedCheckIn : 0;
  const call = useAiCall(checkInCallId);
  const savedPtt = useStore((s) => s.pushToTalk);
  const setStore = useStore((s) => s.set);
  const applyPtt = call.setPushToTalk;
  useEffect(() => applyPtt(savedPtt), [applyPtt, savedPtt]);
  const setPushToTalk = (on: boolean) => setStore({ pushToTalk: on });
  const showToast = useStore((s) => s.showToast);
  const voiceOn = useStore((s) => s.consents.voice);
  const toggleConsent = useStore((s) => s.toggleConsent);
  const clones = useClones().data;
  const myPersonas = usePersonas().data;
  const targets: Target[] = [
    ...PERSONAS.map((k) => ({ key: k, label: t.personas[k], body: { persona: k } })),
    ...(clones ?? []).filter(isUsableClone).map((c) => ({
      key: `clone-${c.id}`,
      label: t.clone(parentName(c.parentLabel)),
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
    ? targets.find((x) => x.key.startsWith(params.target as string))?.key
    : undefined;
  const target = targets.find((x) => x.key === (picked ?? wanted)) ?? targets[0];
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
      showToast(t.registered(name, cycleLabel(draft.cycle)));
      setDraft(null);
    } catch {
      showToast(t.registerFailed);
    } finally {
      setSaving(false);
    }
  };
  const openSource = (url: string) =>
    openExternalUrl(url).catch(() => showToast(t.openSourceFailed));
  const { devices, deviceDone } = call;
  const voice = useRef<AlarmVoice>({});
  const { voiceOwnerId, personaId } = target.body;
  useEffect(() => {
    voice.current = { voiceOwnerId, personaId };
  }, [voiceOwnerId, personaId]);
  useEffect(() => {
    devices.forEach((d) => void runDeviceAction(d, { voice: voice.current, onDone: deviceDone }));
  }, [devices, deviceDone]);
  const withCheckIn = (b: StartAiCallBody): StartAiCallBody => ({
    ...b,
    ...(checkInCallId && { checkInCallId }),
  });
  const ringIncoming = !!checkInCallId && params.ring === '1';
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!voiceOn || !checkInCallId || ringIncoming || autoStarted.current || call.phase !== 'idle')
      return;
    autoStarted.current = true;
    void call.start(withCheckIn(target.body), deviceCapabilities());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkInCallId, voiceOn]);
  // 잇지 못한 안부 전화(동의 꺼짐·거절·안 받음)는 화면을 떠날 때 시스템 통화를 끝낸다. 벨을 받아 이은 전화는 answer가 표시한다.
  useEffect(
    () => () => {
      if (checkInCallId && !autoStarted.current) checkInCallNative?.endCall(checkInCallId);
    },
    [checkInCallId],
  );
  const label = (checkInCallId && params.callerName) || target.label;
  const chosenPersona = myPersonas?.find((p) => p.id === target.personaId);
  const [ringing, setRinging] = useState(ringIncoming);
  const answered = useRef(false);
  useEffect(() => {
    // 음성 동의가 꺼져 있으면 동의 화면을 먼저 보여 준다. 켜면 그때 울린다.
    if (!ringing || !voiceOn) return;
    answered.current = false;
    Vibration.vibrate(RING_PATTERN, true);
    const ringMs = checkInCallId ? CHECK_IN_RING_MS : RING_MS;
    const tone = startRingtone(ringMs / 1000);
    const timer = setTimeout(() => {
      setRinging(false);
      showToast(tr(messages).noAnswer);
      if (checkInCallId) goBack();
    }, ringMs);
    return () => {
      clearTimeout(timer);
      Vibration.cancel();
      tone.stop(!answered.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ringing, voiceOn, showToast]);
  const decline = useCallback(() => {
    setRinging(false);
    if (!checkInCallId) return;
    declineCheckInCall(checkInCallId).catch(() => undefined);
    goBack();
  }, [checkInCallId]);
  const answer = () => {
    answered.current = true;
    autoStarted.current = true;
    setRinging(false);
    void call.start(withCheckIn(target.body), deviceCapabilities());
  };
  const [elapsed, setElapsed] = useState(0);
  const live = call.phase === 'live';
  const liveAt = call.liveAt;
  useEffect(() => {
    if (!live || liveAt === null) return;
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - liveAt) / 1000)), 1000);
    return () => {
      clearInterval(tick);
      setElapsed(0);
    };
  }, [live, liveAt]);
  const inCall = ringing || call.phase === 'connecting' || live;
  const ringingIdle = ringing && call.phase === 'idle';
  const endCall = call.end;
  useEffect(() => {
    if (!inCall) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ringingIdle) decline();
      else if (live) endCall();
      return true;
    });
    return () => sub.remove();
  }, [inCall, ringingIdle, live, endCall, decline]);
  const lock = <Stack.Screen options={{ gestureEnabled: !inCall }} />;
  const avatar = chosenPersona ? (
    <PersonaAvatar persona={chosenPersona} size={180} />
  ) : (
    <Avatar name={label} size={180} ai />
  );

  const header = <AppBar title={t.title} onBack={goBack} />;

  if (!voiceOn && call.phase === 'idle')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta onPress={() => toggleConsent('voice')}>{t.voiceAgree}</Cta>
          </BottomCTA>
        }>
        <StepCard art="bubble" title={t.voiceOffTitle} sub={t.voiceOffSub} />
      </Screen>
    );

  if (ringing && call.phase === 'idle')
    return (
      <PhoneBackdrop>
        {lock}
        <View accessibilityLiveRegion="polite" className="items-center gap-1">
          <PhoneText size="sub" soft>
            {t.incoming}
          </PhoneText>
          <PhoneText size="name">{label}</PhoneText>
        </View>
        <View className="flex-1 items-center justify-center">{avatar}</View>
        <View className="flex-row justify-between px-6">
          <PhoneButton icon="phoneFill" hangUp label={t.decline} tone="decline" onPress={decline} />
          <PhoneButton icon="phoneFill" label={t.accept} tone="accept" onPress={answer} />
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
              {t.callTo(label)}
            </Cta>
          </BottomCTA>
        }>
        <StepCard art="bubble" title={t.introTitle} sub={t.introSub}>
          <View className="flex-row flex-wrap gap-2">
            {targets.map((x) => (
              <Pill
                key={x.key}
                on={target.key === x.key}
                onPress={() => setPicked(x.key)}
                size="md">
                {x.label}
              </Pill>
            ))}
          </View>
        </StepCard>
        <Note className="mt-3">{t.aiNote}</Note>
        <Note className="mt-2">{t.memoNote}</Note>
      </Screen>
    );

  if (call.phase === 'failed')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta tone="fill" onPress={goBack}>
              {t.leave}
            </Cta>
          </BottomCTA>
        }>
        <ErrorState
          title={t.failedTitle}
          sub={call.error ?? undefined}
          onRetry={
            call.retryable
              ? () => call.start(withCheckIn(target.body), deviceCapabilities())
              : call.reset
          }
        />
      </Screen>
    );

  if (call.phase === 'ending')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta tone="fill" onPress={goBack}>
              {t.leave}
            </Cta>
          </BottomCTA>
        }>
        <StepCard art="list" title={t.endedTitle} sub={t.ending} />
        <Skeleton variant="list" />
      </Screen>
    );

  if (call.phase === 'summary')
    return (
      <Screen
        header={header}
        footer={
          <BottomCTA>
            <Cta onPress={goBack}>{t.done}</Cta>
          </BottomCTA>
        }>
        {call.endedByLimit && <Note className="mb-3">{t.endedByLimit}</Note>}
        <StepCard art="list" title={t.endedTitle} sub={call.summary || t.noSummary} />
        {call.sources.length > 0 && (
          <>
            <SectionTitle>{t.webSources}</SectionTitle>
            <ListCard>
              {call.sources.map((x, i) => (
                <LinkRow
                  key={x.url}
                  title={x.title || x.url}
                  onPress={() => void openSource(x.url)}
                  divider={i > 0}
                />
              ))}
            </ListCard>
          </>
        )}
        {call.candidates.length > 0 && (
          <>
            <SectionTitle>{t.registerAsk}</SectionTitle>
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
                          {t.registeredLabel}
                        </Text>
                      ) : (
                        <MiniBtn onPress={() => setDraft(draftFrom(i, c))}>{t.register}</MiniBtn>
                      )
                    }
                  />
                );
              })}
            </ListCard>
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              {t.registerHint}
            </Text>
          </>
        )}
        <Sheet visible={!!draft} onClose={() => !saving && setDraft(null)}>
          {draft && (
            <>
              <Text variant="head">{t.sheetTitle}</Text>
              <Text variant="sub" tone="text2" className="mt-1.5">
                {draft.hint ? t.suggestedWithHint(draft.hint) : t.suggested}
              </Text>
              <View className="mt-5">
                <Field
                  label={t.whatToDo}
                  value={draft.name}
                  onChangeText={(name) => edit({ name })}
                  maxLength={TASK_NAME_MAX}
                />
              </View>
              <Text variant="meta" tone="text3" className="mt-5">
                {t.category}
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {categories.map(([k, l]) => (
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
                {t.howOften}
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
                {t.registerCta}
              </Cta>
            </>
          )}
        </Sheet>
      </Screen>
    );

  const status =
    call.phase === 'connecting'
      ? t.connecting
      : call.muted
        ? t.mutedStatus
        : !call.pushToTalk
          ? t.listening
          : call.talking
            ? t.listening
            : call.aiSpeaking
              ? t.aiSpeaking
              : call.thinking
                ? t.thinking
                : t.pressToTalk;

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
        {call.clonedVoice && (
          <PhoneText size="sub" soft>
            {t.clonedVoice}
          </PhoneText>
        )}
        {call.sources.length > 0 && (
          <View className="max-w-full items-center gap-2">
            <PhoneText size="sub" soft>
              {t.webSources}
            </PhoneText>
            {call.sources.map((x) => (
              <PhoneLink
                key={x.url}
                label={x.title || x.url}
                onPress={() => void openSource(x.url)}
              />
            ))}
          </View>
        )}
        <PhoneChip
          label={t.pttToggle}
          on={call.pushToTalk}
          disabled={!live}
          onPress={() => setPushToTalk(!call.pushToTalk)}
        />
        {call.pushToTalk && (
          <PhoneTalkButton
            label={call.talking ? t.talkingRelease : t.holdToTalk}
            hint={t.talkHint}
            talking={call.talking}
            disabled={!live || call.muted}
            onStart={call.pressTalk}
            onStop={call.releaseTalk}
          />
        )}
      </View>
      <View className="gap-7 px-6">
        <View className="flex-row justify-between">
          <PhoneButton
            icon="speakerWave"
            label={t.speaker}
            on={call.speaker}
            disabled={!live}
            onPress={call.toggleSpeaker}
          />
          <PhoneButton
            icon="microphoneSlash"
            label={t.mute}
            on={call.muted}
            disabled={!live}
            onPress={call.toggleMute}
          />
          <PhoneButton
            icon="squareFill"
            label={t.stopTalking}
            disabled={!live}
            onPress={call.interrupt}
          />
        </View>
        <View className="items-center">
          <PhoneButton
            icon="phoneFill"
            hangUp
            label={t.endCall}
            tone="decline"
            onPress={live ? call.end : goBack}
          />
        </View>
      </View>
    </PhoneBackdrop>
  );
}
