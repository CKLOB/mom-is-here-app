import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSpeak, useTranscribe } from '@/entities/ai-voice';
import { isUsableClone, parentName, useClones } from '@/entities/clone';
import {
  resolvePartner,
  useAiChat,
  useConversation,
  useConversationPartner,
  useConversations,
  useDeleteConversation,
  useRefreshWakeUp,
  useWakeUpProposal,
  type ChatMessage as AiMessage,
  type ConversationSummary,
} from '@/entities/ai-chat';
import { useQuickAsks, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { usePermission } from '@/features/permission';
import {
  hasMicPermission,
  requestMicPermission,
  useSpeechPlayer,
  useVoiceInput,
  VOICE_TYPE,
  VoiceMicDenied,
} from '@/features/voice-chat';
import { deviceCapabilities, runDeviceActions } from '@/features/phone-agent';
import { ApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import {
  Avatar,
  Column,
  Cta,
  ErrorState,
  Icon,
  IconDot,
  Illust,
  KeyboardChatScrollView,
  KeyboardFooter,
  Note,
  PressableScale,
  Pill,
  Sheet,
  Skeleton,
  Text,
  TopTabs,
  useBottomGap,
} from '@/shared/ui';

import { PersonaAvatar, usePersonas } from '@/entities/ai-persona';
import { toChatViews } from '../model/chat-view';
import { ChatMessage, Rise } from './chat-message';
import { messages } from './messages';
import { ReportSheet } from './report-sheet';
import { WakeUpCard } from './wake-up-card';
import { WaveBar } from './wave-bar';

const PERSONAS = ['basic', 'mom', 'custom'] as const;
type Persona = (typeof PERSONAS)[number];

export function ParentsPage() {
  const t = useT(messages);
  const quickAsks = useQuickAsks();
  const insets = useSafeAreaInsets();
  const { colors, type, font } = useTheme();
  const consents = useStore((s) => s.consents);
  const toggleConsent = useStore((s) => s.toggleConsent);
  const showToast = useStore((s) => s.showToast);
  const setMicPerm = (v: 'denied') => useStore.getState().setPerm('mic', v);
  const setFeedback = useStore((s) => s.setFeedback);
  const clones = useClones();
  const activeClone = clones.data?.find(isUsableClone);

  const [history, setHistory] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [perm, setPerm] = useState(false);
  const mic = usePermission('mic');
  const openVoice = async () => {
    if (await hasMicPermission()) {
      useStore.getState().setPerm('mic', 'granted');
      return listenNow();
    }
    mic.request(async () => {
      if (await requestMicPermission()) return listenNow();
      setMicPerm('denied');
      showToast(t.micDenied);
    });
  };
  const [picked, setPersona] = useState<Persona | null>(null);
  const partner = useConversationPartner();
  const myPersonas = usePersonas().data;
  const pickedId = useStore((s) => s.personaId);
  const lastId = partner?.kind === 'persona' ? partner.personaId : undefined;
  const persona =
    picked ??
    (partner?.kind === 'clone' && activeClone
      ? 'mom'
      : myPersonas?.some((p) => p.id === lastId)
        ? 'custom'
        : 'basic');
  const personaId = picked ? pickedId : (lastId ?? pickedId);
  const mine =
    persona === 'custom'
      ? (myPersonas?.find((p) => p.id === personaId) ?? myPersonas?.[0])
      : undefined;
  const dadClone = persona === 'mom' && activeClone?.parentLabel === 'DAD';
  const aiAvatar = mine ? (
    <PersonaAvatar persona={mine} size={32} />
  ) : dadClone ? (
    <Avatar name={parentName('DAD')} ai dad size={32} />
  ) : undefined;
  const ai = useAiChat({
    cloneId: persona === 'mom' ? activeClone?.id : undefined,
    personaId: mine?.id,
    deviceCapabilities,
  });
  const alarmVoice = {
    voiceOwnerId: persona === 'mom' ? activeClone?.parentMemberId : undefined,
    personaId: mine?.id,
  };
  const chat = toChatViews(ai.messages, ai.pending);
  const typing = ai.sending;
  const params = useLocalSearchParams<{ proposal?: string }>();
  const proposalId = Number(params.proposal) || null;
  const proposal = useWakeUpProposal(proposalId).data;
  const refreshProposal = useRefreshWakeUp();
  const [cardAt, setCardAt] = useState<{ id: number; index: number } | null>(null);
  const cardIndex = cardAt && cardAt.id === proposalId ? cardAt.index : null;
  const answering =
    proposalId != null && cardIndex == null && proposal?.status === 'OPEN' ? proposalId : undefined;
  const card = proposalId != null && (
    <Rise>
      <WakeUpCard key={proposalId} id={proposalId} voice={alarmVoice} />
    </Rise>
  );
  const [text, setText] = useState('');
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [speakingLabel, setSpeakingLabel] = useState(t.readingDefault);
  const player = useSpeechPlayer();
  const stopPlayer = player.stop;
  const speakAnswer = useSpeak();
  const input = useVoiceInput();
  const transcribe = useTranscribe();
  const stopSpeaking = () => {
    player.stop();
    setSpeaking(null);
  };
  const voiceSeq = useRef(0);
  const voiceAsk = useRef(false);
  const cancelInput = input.cancel;
  const cancelVoice = useCallback(() => {
    voiceSeq.current++;
    cancelInput();
    setListening(false);
  }, [cancelInput]);
  const focused = useRef(true);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        stopPlayer();
        setSpeaking(null);
        cancelVoice();
      };
    }, [stopPlayer, cancelVoice]),
  );

  const scroll = useRef<ScrollViewInstance>(null);
  const stick = useRef(true);
  const settledId = useRef<number | null>(null);
  const { ref: bodyRef, onLayout: onBodyLayout, gap: bottomGap } = useBottomGap();
  useEffect(() => {
    stick.current = true;
  }, [chat.length, typing, proposalId, proposal?.status]);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const speak = (answer: AiMessage | undefined, force = false) => {
    if (!answer || !(voice || force)) return;
    const key = `m${answer.id}`;
    setSpeaking(key);
    const ownerId = persona === 'mom' ? activeClone?.parentMemberId : undefined;
    speakAnswer.mutate(
      { text: answer.content, messageId: answer.id, ownerId },
      {
        onSuccess: (r) => {
          if (!focused.current) return setSpeaking((cur) => (cur === key ? null : cur));
          setSpeakingLabel(
            r.source === 'CLONED' && activeClone
              ? t.readingCloned(parentName(activeClone.parentLabel))
              : t.readingDefault,
          );
          player
            .play(r.audio)
            .catch(() => showToast(t.playFailed))
            .finally(() => setSpeaking((cur) => (cur === key ? null : cur)));
        },
        onError: (e) => {
          setSpeaking((cur) => (cur === key ? null : cur));
          showToast(e instanceof ApiError ? e.message : t.speakFailed);
        },
      },
    );
  };

  const finishListening = async () => {
    const seq = ++voiceSeq.current;
    setListening(false);
    try {
      const uri = await input.stop();
      if (seq !== voiceSeq.current) return;
      if (!uri) return showToast(t.notHeard);
      const heard = (await transcribe.mutateAsync({ uri, type: VOICE_TYPE })).trim();
      if (seq !== voiceSeq.current) return;
      if (!heard) return showToast(t.notHeard);
      setText((cur) => (cur.trim() ? `${cur.trim()} ${heard}` : heard));
      voiceAsk.current = true;
      setVoice(false);
    } catch (e) {
      if (seq !== voiceSeq.current) return;
      showToast(e instanceof ApiError ? e.message : t.transcribeFailed);
    }
  };
  const startListening = async () => {
    stopSpeaking();
    const seq = ++voiceSeq.current;
    setListening(true);
    try {
      const started = await input.start();
      if (!started && seq === voiceSeq.current) setListening(false);
    } catch (e) {
      if (seq !== voiceSeq.current) return;
      setListening(false);
      showToast(e instanceof VoiceMicDenied ? e.message : t.recordFailed);
    }
  };
  const listenNow = () => {
    setVoice(true);
    void startListening();
  };
  const closeVoice = () => {
    cancelVoice();
    setVoice(false);
  };
  const answered = (a: AiMessage | undefined, read = false, said?: string) => {
    speak(a, read);
    runDeviceActions(a?.actions, alarmVoice, said);
    if (proposalId != null) void refreshProposal();
  };
  const send = (q: string) => {
    if (!q.trim() || typing) return;
    const read = voiceAsk.current;
    voiceAsk.current = false;
    setText('');
    if (proposalId != null && cardIndex == null)
      setCardAt({ id: proposalId, index: ai.messages.length });
    ai.ask(q, answering).then((a) => answered(a, read, q));
  };
  const canSend = !!text.trim() && !typing && (persona !== 'custom' || !!mine);

  const momOff = !activeClone;
  const cloneName = activeClone ? parentName(activeClone.parentLabel) : t.parents;
  const personas = PERSONAS.map((k) =>
    k === 'mom' && activeClone
      ? ([k, t.cloneTab(parentName(activeClone.parentLabel))] as const)
      : ([k, t.personas[k]] as const),
  );

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <Column>
        <MainHeader
          right={
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.call}
                onPress={() =>
                  router.push({
                    pathname: '/ai-call',
                    params:
                      persona === 'mom'
                        ? { target: 'clone' }
                        : persona === 'custom' && mine
                          ? { target: `persona-${mine.id}` }
                          : {},
                  })
                }
                hitSlop={6}
                className="size-10 items-center justify-center">
                <Icon name="phoneFill" size={24} className="text-text-off" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.history}
                onPress={() => setHistory(true)}
                hitSlop={6}
                className="size-10 items-center justify-center">
                <Icon name="history" size={24} className="text-text-off" />
              </Pressable>
            </>
          }
        />
        <TopTabs items={personas} value={persona} onChange={setPersona} />
        {persona === 'custom' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="max-h-14 grow-0"
            contentContainerClassName="items-center gap-2 px-4 py-2">
            {myPersonas?.map((p) => (
              <Pill
                key={p.id}
                size="sm"
                on={mine?.id === p.id}
                onPress={() => {
                  setPersona('custom');
                  useStore.getState().set({ personaId: p.id });
                }}>
                {p.name}
              </Pill>
            ))}
            <Pill
              size="sm"
              on={false}
              onPress={() => router.push(myPersonas?.length ? '/my/personas' : '/my/persona-edit')}>
              {myPersonas?.length ? t.manage : t.newPersona}
            </Pill>
          </ScrollView>
        )}
      </Column>

      <View ref={bodyRef} onLayout={onBodyLayout} className="flex-1">
        <KeyboardChatScrollView
          ref={scroll}
          offset={bottomGap}
          className="flex-1"
          contentContainerClassName="w-full max-w-content self-center gap-5 px-4 pb-5 pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => {
            if (!stick.current) return;
            stick.current = false;
            const settled = settledId.current === ai.conversationId || ai.messages.length <= 2;
            scroll.current?.scrollToEnd({ animated: settled });
            if (!ai.isLoading) settledId.current = ai.conversationId;
          }}>
          {persona === 'mom' && momOff && (
            <Rise className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
              <Text variant="sub" tone="text2" className="flex-1">
                {t.momOffBefore}
                <Text variant="sub" weight="semibold">
                  {t.momOffStrong}
                </Text>
                {t.momOffAfter}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/family/clone')}
                className="h-9 shrink-0 justify-center rounded-chip bg-fill px-3.5 active:opacity-60">
                <Text variant="sub" weight="semibold">
                  {t.settings}
                </Text>
              </Pressable>
            </Rise>
          )}
          {persona === 'mom' && !momOff && (
            <Rise className="rounded-card bg-card px-5 py-4">
              <Text variant="sub" tone="text2">
                {t.cloneNoteBefore(cloneName)}
                <Text variant="sub" weight="semibold">
                  {t.cloneNoteStrong}
                </Text>
                {t.cloneNoteAfter(cloneName)}
              </Text>
            </Rise>
          )}
          {ai.isLoading && <Skeleton variant="list" />}
          {ai.loadError && (
            <Note>
              <Text variant="sub" tone="text2">
                {t.loadFailed}
                <Text
                  variant="sub"
                  weight="semibold"
                  accessibilityRole="button"
                  onPress={() => ai.refetch()}>
                  {t.reload}
                </Text>
              </Text>
            </Note>
          )}
          {chat.length === 0 && !card && !ai.isLoading && !ai.loadError && (
            <Rise className="items-center rounded-card bg-card p-6">
              <Illust name="bubble" size={96} glow />
              <Text variant="head" className="mt-3 text-center">
                {t.emptyTitle}
              </Text>
              <Text variant="sub" tone="text2" className="mt-1.5 text-center">
                {t.emptySub}
              </Text>
            </Rise>
          )}
          {chat.map((m, i) => (
            <Fragment key={m.key}>
              {i === cardIndex && card}
              <ChatMessage
                m={m}
                speaking={speaking === m.key}
                speakingLabel={speakingLabel}
                onStopSpeaking={stopSpeaking}
                aiAvatar={aiAvatar}
                voice={alarmVoice}
                onReport={() => setReport(m.key)}
                onRetry={() => {
                  if (m.kind === 'failed') ai.retry(m.pendingKey)?.then((a) => answered(a));
                }}
                onDiscard={() => {
                  if (m.kind === 'failed') ai.discard(m.pendingKey);
                }}
              />
            </Fragment>
          ))}
          {(cardIndex == null || cardIndex >= chat.length) && card}
          {typing && (
            <View className="flex-row items-center gap-2.5">
              {aiAvatar ?? <Avatar name={t.momDad} ai size={32} />}
              <View className="flex-row gap-1 rounded-card bg-card p-4">
                {[0, 1, 2].map((i) => (
                  <WaveBar key={i} delay={i * 150} className="size-1.5 rounded-chip bg-text-off" />
                ))}
              </View>
            </View>
          )}
        </KeyboardChatScrollView>

        <KeyboardFooter gap={bottomGap}>
          <Column>
            <View className="bg-page px-4 pb-3 pt-2">
              {!voice && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  className="-mx-4 mb-2.5 grow-0"
                  contentContainerClassName="gap-2 px-4">
                  {quickAsks.map((q) => (
                    <PressableScale
                      key={q}
                      accessibilityRole="button"
                      onPress={() => send(q)}
                      disabled={typing}
                      accessibilityState={{ disabled: typing }}
                      scaleTo={0.93}
                      // ds-ok: 외곽선 칩 (웹 inset 1px hairline)
                      className="h-8 shrink-0 justify-center rounded-chip border border-hairline px-3.5">
                      <Text variant="sub" tone="text2">
                        {q}
                      </Text>
                    </PressableScale>
                  ))}
                </ScrollView>
              )}
              {voice ? (
                <View className="items-center rounded-card bg-card py-4">
                  <View className="h-8 flex-row items-center gap-1">
                    {listening ? (
                      Array.from({ length: 14 }).map((_, i) => (
                        <WaveBar
                          key={i}
                          delay={(i % 5) * 120}
                          className="h-7 w-1 rounded-chip bg-accent"
                        />
                      ))
                    ) : (
                      <Text variant="sub" tone="text3">
                        {!consents.voice
                          ? t.needVoiceConsent
                          : transcribe.isPending
                            ? t.transcribing
                            : t.pressToTalk}
                      </Text>
                    )}
                  </View>
                  {listening && (
                    <Text variant="sub" tone="text2" className="mt-1">
                      {t.listening}
                    </Text>
                  )}
                  <View className="mt-3 w-full flex-row items-start justify-between px-6">
                    <View className="w-16 items-center gap-1">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={listening ? t.cancelTalk : t.useKeyboard}
                        onPress={listening ? cancelVoice : closeVoice}
                        className="size-11 items-center justify-center rounded-chip bg-fill active:opacity-60">
                        <Icon
                          name={listening ? 'close' : 'keyboard'}
                          size={22}
                          className="text-text-2"
                        />
                      </Pressable>
                      <Text variant="meta" tone="text3">
                        {listening ? t.cancelTalk : t.useKeyboard}
                      </Text>
                    </View>
                    <View className="items-center gap-1">
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={listening ? t.stopTalking : t.talk}
                        scaleTo={0.9}
                        accessibilityState={{ disabled: !consents.voice || transcribe.isPending }}
                        disabled={!consents.voice || transcribe.isPending}
                        onPress={listening ? finishListening : startListening}
                        className={cn(
                          'size-16 items-center justify-center rounded-chip bg-accent',
                          (!consents.voice || transcribe.isPending) && 'opacity-35',
                        )}>
                        <Icon
                          name={listening ? 'checkThick' : 'microphone'}
                          size={26}
                          className="text-on-accent"
                        />
                      </PressableScale>
                      <Text variant="meta" tone="text3">
                        {listening ? t.stopTalking : t.talk}
                      </Text>
                    </View>
                    <View className="w-16" />
                  </View>
                </View>
              ) : (
                <View className="flex-row items-center gap-2 rounded-card bg-card p-1.5">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.askByVoice}
                    onPress={() => (consents.voice ? openVoice() : setPerm(true))}
                    className="size-11 shrink-0 items-center justify-center rounded-chip active:opacity-60">
                    <Icon name="microphone" size={22} className="text-text-2" />
                  </Pressable>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={t.inputPlaceholder}
                    placeholderTextColor={colors.textOff}
                    returnKeyType="send"
                    submitBehavior="submit"
                    onSubmitEditing={() => send(text)}
                    maxLength={1000}
                    accessibilityLabel={t.inputLabel}
                    className="h-11 min-w-0 flex-1 py-0 text-text-1"
                    style={[
                      { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                      font('medium'),
                    ]}
                  />
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={t.send}
                    scaleTo={0.88}
                    accessibilityState={{ disabled: !canSend }}
                    disabled={!canSend}
                    onPress={() => send(text)}
                    className={cn(
                      'size-11 shrink-0 items-center justify-center rounded-cta',
                      canSend ? 'bg-accent active:bg-accent-press' : 'bg-muted',
                    )}>
                    <Icon
                      name="arrowUp"
                      size={20}
                      className={canSend ? 'text-on-accent' : 'text-text-off'}
                    />
                  </PressableScale>
                </View>
              )}
            </View>
          </Column>
        </KeyboardFooter>
      </View>

      <Sheet visible={history} onClose={() => setHistory(false)}>
        <View className="flex-row items-center justify-between">
          <Text variant="head">{t.history}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setPersona(persona);
              if (mine) useStore.getState().set({ personaId: mine.id });
              ai.reset();
              setCardAt(null);
              stopSpeaking();
              setHistory(false);
              showToast(t.newChatStarted);
            }}
            className="h-9 flex-row items-center gap-1 rounded-inset bg-fill px-3 active:opacity-60">
            <Icon name="plus" size={16} className="text-text-2" />
            <Text variant="sub" weight="medium" tone="text2">
              {t.newChat}
            </Text>
          </Pressable>
        </View>
        <ConversationList
          visible={history}
          currentId={ai.conversationId}
          onOpen={(c) => {
            const last = resolvePartner(c, useConversation.getState().partners[c.conversationId]);
            const mineId = last?.kind === 'persona' ? last.personaId : undefined;
            if (myPersonas?.some((p) => p.id === mineId)) {
              useStore.getState().set({ personaId: mineId });
              setPersona('custom');
            } else {
              const clone = last ? last.kind === 'clone' : c.cloneId != null;
              setPersona(clone && activeClone ? 'mom' : 'basic');
            }
            ai.open(c.conversationId);
            setCardAt(null);
            stopSpeaking();
            setHistory(false);
          }}
        />
      </Sheet>

      <ReportSheet
        visible={!!report}
        onClose={() => setReport(null)}
        onSend={() => {
          if (report) setFeedback(report, 'down');
          setReport(null);
          showToast(t.reportThanks);
        }}
      />
      {mic.sheet}
      <Sheet visible={perm} onClose={() => setPerm(false)}>
        <IconDot name="microphone" size={56} />
        <Text variant="head" className="mt-4">
          {t.voiceConsentTitle}
        </Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          {t.voiceConsentBody}
        </Text>
        <View className="mt-6 gap-2">
          <Cta
            onPress={() => {
              toggleConsent('voice');
              setPerm(false);
              showToast(t.voiceOn);
              timers.current.push(setTimeout(openVoice, 350));
            }}>
            {t.agreeAndOn}
          </Cta>
          <Cta tone="fill" onPress={() => setPerm(false)}>
            {t.keyboardInstead}
          </Cta>
        </View>
      </Sheet>
    </View>
  );
}

const dayLabel = (iso: string, t: { today: string; date: (mo: number, d: number) => string }) => {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString() ? t.today : t.date(d.getMonth() + 1, d.getDate());
};

function ConversationList({
  visible,
  currentId,
  onOpen,
}: {
  visible: boolean;
  currentId: number | null;
  onOpen: (c: ConversationSummary) => void;
}) {
  const t = useT(messages);
  const query = useConversations(visible);
  const del = useDeleteConversation();
  const showToast = useStore((s) => s.showToast);
  const items: ConversationSummary[] = (query.data?.pages ?? []).flatMap((p) => p.items);
  const confirmDelete = (c: ConversationSummary) =>
    Alert.alert(t.deleteChatTitle, t.deleteChatBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          del.mutate(c.conversationId, {
            onSuccess: () => showToast(t.chatDeleted),
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);

  return (
    <View className="-mx-1 mt-4">
      {query.isPending ? (
        <Skeleton variant="list" />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <Text variant="sub" tone="text3" className="px-1 py-6 text-center">
          {t.noHistory}
        </Text>
      ) : (
        items.map((c) => (
          <View key={c.conversationId} className="flex-row items-start">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: c.conversationId === currentId }}
              onPress={() => onOpen(c)}
              className="min-w-0 flex-1 flex-row items-start gap-3 rounded-inset px-1 py-3 active:bg-inset">
              <IconDot name="bubble" size={36} />
              <View className="min-w-0 flex-1">
                <View className="flex-row justify-between gap-2">
                  <Text weight="medium" numberOfLines={1} className="shrink">
                    {c.title}
                  </Text>
                  <Text variant="meta" tone="text3" className="shrink-0">
                    {dayLabel(c.lastMessageAt, t)}
                  </Text>
                </View>
                <Text variant="sub" tone="text3" numberOfLines={1}>
                  {c.lastMessagePreview}
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.deleteChat}
              hitSlop={8}
              onPress={() => confirmDelete(c)}
              className="size-11 items-center justify-center active:opacity-60">
              <Icon name="trash" size={18} className="text-text-off" />
            </Pressable>
          </View>
        ))
      )}
      {query.hasNextPage && (
        <Pressable
          accessibilityRole="button"
          onPress={() => query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
          className="mt-2 h-11 items-center justify-center rounded-cta bg-fill active:opacity-70">
          <Text variant="sub" weight="semibold" tone="text2">
            {query.isFetchingNextPage ? t.loading : t.more}
          </Text>
        </Pressable>
      )}
      <Text variant="meta" tone="text3" className="mt-3 px-1">
        {t.retention}
      </Text>
    </View>
  );
}
