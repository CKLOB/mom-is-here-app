import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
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
import { parentName, useClones } from '@/entities/clone';
import {
  useAiChat,
  useConversations,
  useDeleteConversation,
  type ChatMessage as AiMessage,
  type ConversationSummary,
} from '@/entities/ai-chat';
import { quickAsks, useStore } from '@/entities/demo';
import { MainHeader } from '@/features/main-header';
import { usePermission } from '@/features/permission';
import {
  requestMicPermission,
  useSpeechPlayer,
  useVoiceInput,
  VOICE_TYPE,
  VoiceMicDenied,
} from '@/features/voice-chat';
import { ApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { stripMarkdown } from '@/shared/lib/markdown';
import { useTheme } from '@/shared/lib/theme';
import {
  Avatar,
  Cta,
  ErrorState,
  Icon,
  IconDot,
  Illust,
  KeyboardAvoid,
  Note,
  PressableScale,
  Pill,
  Sheet,
  Skeleton,
  Text,
  TopTabs,
} from '@/shared/ui';

import { PersonaAvatar, usePersonas } from '@/entities/ai-persona';
import { toChatViews } from '../model/chat-view';
import { ChatMessage, Rise } from './chat-message';
import { ReportSheet } from './report-sheet';
import { WaveBar } from './wave-bar';

const PERSONAS = [
  ['basic', '기본 엄빠 AI'],
  ['mom', '부모 클론'],
  ['custom', '내 엄마'],
] as const;
type Persona = (typeof PERSONAS)[number][0];

export function ParentsPage() {
  const insets = useSafeAreaInsets();
  const { colors, type, font } = useTheme();
  const consents = useStore((s) => s.consents);
  const toggleConsent = useStore((s) => s.toggleConsent);
  const showToast = useStore((s) => s.showToast);
  const setMicPerm = (v: 'denied') => useStore.getState().setPerm('mic', v);
  const setFeedback = useStore((s) => s.setFeedback);
  const clones = useClones();
  // 승인까지 끝나 켜진 클론. 없으면 기본 엄빠 AI로 답한다
  const activeClone = clones.data?.find((c) => c.status === 'ACTIVE');

  const [history, setHistory] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [perm, setPerm] = useState(false);
  const mic = usePermission('mic');
  // "계속하기"를 누르면 휴대폰 마이크 권한 창을 바로 띄우고, 허용했을 때만 음성 질문을 연다
  const openVoice = () =>
    mic.request(async () => {
      if (await requestMicPermission()) return setVoice(true);
      setMicPerm('denied');
      showToast('마이크를 허용하지 않아 음성 질문을 쓸 수 없어요');
    });
  const [persona, setPersona] = useState<Persona>('basic');
  // 내가 만든 AI 엄마. 고른 적이 없거나 지웠으면 첫 번째로 대화한다
  const myPersonas = usePersonas().data;
  const personaId = useStore((s) => s.personaId);
  const mine =
    persona === 'custom'
      ? (myPersonas?.find((p) => p.id === personaId) ?? myPersonas?.[0])
      : undefined;
  const aiAvatar = mine ? <PersonaAvatar persona={mine} size={32} /> : undefined;
  const ai = useAiChat({
    cloneId: persona === 'mom' ? activeClone?.id : undefined,
    personaId: mine?.id,
  });
  const chat = toChatViews(ai.messages, ai.pending);
  const typing = ai.sending;
  const [text, setText] = useState('');
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [speakingLabel, setSpeakingLabel] = useState('기본 합성 음성으로 읽는 중');
  const player = useSpeechPlayer();
  const speakAnswer = useSpeak();
  const input = useVoiceInput();
  const transcribe = useTranscribe();
  const stopSpeaking = () => {
    player.stop();
    setSpeaking(null);
  };

  const scroll = useRef<ScrollViewInstance>(null);
  // 메시지 수나 입력 중 표시가 바뀌면 다음 레이아웃 뒤에 맨 아래로 (웹 scrollIntoView)
  const stick = useRef(true);
  /** 입력 중에는 키보드가 올라오며 대화 영역이 줄어들 때 맨 아래를 붙잡아 둔다 */
  const typingFocus = useRef(false);
  useEffect(() => {
    stick.current = true;
  }, [chat.length, typing]);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  /** 음성으로 물었으면 받은 답을 읽어 준다 */
  const speak = (answer: AiMessage | undefined) => {
    if (!answer || !voice) return;
    const key = `m${answer.id}`;
    setSpeaking(key);
    // 부모 클론과 대화 중이면 그 부모가 등록한 목소리를 먼저 쓴다. 없으면 서버가 기본 음성으로 바꾼다
    const ownerId = persona === 'mom' ? activeClone?.parentMemberId : undefined;
    speakAnswer.mutate(
      { text: stripMarkdown(answer.content), messageId: answer.id, ownerId },
      {
        onSuccess: (r) => {
          setSpeakingLabel(
            r.source === 'CLONED' && activeClone
              ? `${parentName(activeClone.parentLabel)} 목소리를 본뜬 합성 음성으로 읽는 중`
              : '기본 합성 음성으로 읽는 중',
          );
          player
            .play(r.audio)
            .catch(() => showToast('음성을 재생하지 못했어요'))
            .finally(() => setSpeaking((cur) => (cur === key ? null : cur)));
        },
        onError: (e) => {
          setSpeaking((cur) => (cur === key ? null : cur));
          showToast(e instanceof ApiError ? e.message : '음성으로 읽지 못했어요');
        },
      },
    );
  };

  /** 말하기를 끝내면 녹음을 글로 바꿔 질문으로 보낸다 */
  const finishListening = async () => {
    setListening(false);
    try {
      const uri = await input.stop();
      if (!uri) return showToast('잘 듣지 못했어요. 다시 말해 주세요');
      const text = (await transcribe.mutateAsync({ uri, type: VOICE_TYPE })).trim();
      if (text) send(text);
      else showToast('잘 듣지 못했어요. 다시 말해 주세요');
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : '음성을 글로 바꾸지 못했어요');
    }
  };
  const startListening = async () => {
    stopSpeaking();
    try {
      await input.start();
      setListening(true);
    } catch (e) {
      showToast(e instanceof VoiceMicDenied ? e.message : '녹음을 시작하지 못했어요');
    }
  };
  const send = (q: string) => {
    if (!q.trim() || typing) return;
    setText('');
    ai.ask(q).then(speak);
  };
  const canSend = !!text.trim() && !typing && (persona !== 'custom' || !!mine);

  const momOff = !activeClone;
  const personas = PERSONAS.map(([k, l]) =>
    k === 'mom' && activeClone
      ? ([k, `${parentName(activeClone.parentLabel)} 클론`] as const)
      : ([k, l] as const),
  );

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <MainHeader
        right={
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="AI 엄빠와 통화"
              onPress={() =>
                router.push({
                  pathname: '/ai-call',
                  // 지금 대화 중인 상대와 그대로 통화한다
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
              accessibilityLabel="지난 대화"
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
              onPress={() => useStore.getState().set({ personaId: p.id })}>
              {p.name}
            </Pill>
          ))}
          <Pill
            size="sm"
            on={false}
            onPress={() => router.push(myPersonas?.length ? '/my/personas' : '/my/persona-edit')}>
            {myPersonas?.length ? '관리' : '+ AI 엄마 만들기'}
          </Pill>
        </ScrollView>
      )}

      {/* 키보드가 올라오는 만큼 대화와 입력칸을 같은 프레임에 올린다 (하단 탭 높이는 KeyboardAvoid가 뺀다) */}
      <KeyboardAvoid>
        <ScrollView
          ref={scroll}
          className="flex-1"
          contentContainerClassName="gap-5 px-4 pb-5 pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onLayout={() => {
            if (typingFocus.current) scroll.current?.scrollToEnd({ animated: false });
          }}
          onContentSizeChange={() => {
            if (!stick.current) return;
            stick.current = false;
            scroll.current?.scrollToEnd({ animated: true });
          }}>
          {persona === 'mom' && momOff && (
            <Rise className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
              <Text variant="sub" tone="text2" className="flex-1">
                켜진 부모 클론이 아직 없어서{' '}
                <Text variant="sub" weight="semibold">
                  기본 엄빠 AI
                </Text>
                로 답해요.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/family/clone')}
                className="h-9 shrink-0 justify-center rounded-chip bg-fill px-3.5 active:opacity-60">
                <Text variant="sub" weight="semibold">
                  설정
                </Text>
              </Pressable>
            </Rise>
          )}
          {persona === 'mom' && !momOff && (
            <Rise className="rounded-card bg-card px-5 py-4">
              <Text variant="sub" tone="text2">
                {activeClone ? parentName(activeClone.parentLabel) : '부모님'}가 직접 검토하고
                승인한 말투와 노하우로 답하는{' '}
                <Text variant="sub" weight="semibold">
                  AI
                </Text>
                예요. {activeClone ? parentName(activeClone.parentLabel) : '부모님'}가 실제로 한
                말은 아니에요.
              </Text>
            </Rise>
          )}
          {ai.isLoading && <Skeleton variant="list" />}
          {ai.loadError && (
            <Note>
              <Text variant="sub" tone="text2">
                지난 대화를 불러오지 못했어요.{' '}
                <Text
                  variant="sub"
                  weight="semibold"
                  accessibilityRole="button"
                  onPress={() => ai.refetch()}>
                  다시 불러오기
                </Text>
              </Text>
            </Note>
          )}
          {chat.length === 0 && !ai.isLoading && !ai.loadError && (
            <Rise className="items-center rounded-card bg-card p-6">
              <Illust name="bubble" size={96} glow />
              <Text variant="head" className="mt-3 text-center">
                뭐든 편하게 물어봐
              </Text>
              <Text variant="sub" tone="text2" className="mt-1.5 text-center">
                {
                  '요리, 세탁, 청소, 오늘 할 일까지.\n공공기관 자료와 가족 노하우로 답하고 출처를 같이 보여줘요.'
                }
              </Text>
            </Rise>
          )}
          {chat.map((m) => (
            <ChatMessage
              key={m.key}
              m={m}
              speaking={speaking === m.key}
              speakingLabel={speakingLabel}
              onStopSpeaking={stopSpeaking}
              aiAvatar={aiAvatar}
              onReport={() => setReport(m.key)}
              onRetry={() => {
                if (m.kind === 'failed') ai.retry(m.pendingKey)?.then(speak);
              }}
              onDiscard={() => {
                if (m.kind === 'failed') ai.discard(m.pendingKey);
              }}
            />
          ))}
          {typing && (
            <View className="flex-row items-center gap-2.5">
              {aiAvatar ?? <Avatar name="엄빠" ai size={32} />}
              <View className="flex-row gap-1 rounded-card bg-card p-4">
                {[0, 1, 2].map((i) => (
                  <WaveBar key={i} delay={i * 150} className="size-1.5 rounded-chip bg-text-off" />
                ))}
              </View>
            </View>
          )}
        </ScrollView>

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
                      ? '설정에서 음성 이용에 동의해야 해요'
                      : transcribe.isPending
                        ? '글로 바꾸는 중이에요'
                        : '버튼을 누르고 말해보세요'}
                  </Text>
                )}
              </View>
              {listening && (
                <Text variant="sub" tone="text2" className="mt-1">
                  듣고 있어요. 다 말하면 한 번 더 눌러 주세요
                </Text>
              )}
              <View className="mt-3 w-full flex-row items-center justify-between px-6">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="키보드로"
                  onPress={() => {
                    input.cancel();
                    setVoice(false);
                    setListening(false);
                  }}
                  className="size-11 items-center justify-center rounded-chip bg-fill active:opacity-60">
                  <Icon name="keyboard" size={22} className="text-text-2" />
                </Pressable>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={listening ? '말하기 끝' : '말하기'}
                  scaleTo={0.9}
                  accessibilityState={{ disabled: !consents.voice || transcribe.isPending }}
                  disabled={!consents.voice || transcribe.isPending}
                  onPress={listening ? finishListening : startListening}
                  className={cn(
                    'size-16 items-center justify-center rounded-chip',
                    listening ? 'bg-toast' : 'bg-accent',
                    (!consents.voice || transcribe.isPending) && 'opacity-35',
                  )}>
                  <Icon
                    name={listening ? 'arrowUp' : 'microphone'}
                    size={26}
                    className="text-on-accent"
                  />
                </PressableScale>
                <View className="size-11" />
              </View>
            </View>
          ) : (
            <View className="flex-row items-center gap-2 rounded-card bg-card p-1.5">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="음성으로 질문"
                onPress={() => (consents.voice ? openVoice() : setPerm(true))}
                className="size-11 shrink-0 items-center justify-center rounded-chip active:opacity-60">
                <Icon name="microphone" size={22} className="text-text-2" />
              </Pressable>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="생활 질문을 입력하세요"
                placeholderTextColor={colors.textOff}
                returnKeyType="send"
                submitBehavior="submit"
                onSubmitEditing={() => send(text)}
                maxLength={1000}
                accessibilityLabel="생활 질문"
                onFocus={() => {
                  typingFocus.current = true;
                }}
                onBlur={() => {
                  typingFocus.current = false;
                }}
                className="h-11 min-w-0 flex-1 py-0 text-text-1"
                // 한 줄 입력칸에 lineHeight를 주면 iOS에서 글자가 아래로 밀린다
                style={[
                  { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                  font('medium'),
                ]}
              />
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="보내기"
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
      </KeyboardAvoid>

      <Sheet visible={history} onClose={() => setHistory(false)}>
        <View className="flex-row items-center justify-between">
          <Text variant="head">지난 대화</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              ai.reset();
              stopSpeaking();
              setHistory(false);
              showToast('새 대화를 시작했어요');
            }}
            className="h-9 flex-row items-center gap-1 rounded-inset bg-fill px-3 active:opacity-60">
            <Icon name="plus" size={16} className="text-text-2" />
            <Text variant="sub" weight="medium" tone="text2">
              새 대화
            </Text>
          </Pressable>
        </View>
        <ConversationList
          visible={history}
          currentId={ai.conversationId}
          onOpen={(id) => {
            ai.open(id);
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
          showToast('알려줘서 고마워요. 검토해서 고칠게요');
        }}
      />
      {mic.sheet}
      <Sheet visible={perm} onClose={() => setPerm(false)}>
        <IconDot name="microphone" size={56} />
        <Text variant="head" className="mt-4">
          음성으로 물어보려면 동의가 필요해요
        </Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          말한 내용은 글로 바꾼 뒤 음성은 바로 지워요. 동의한 뒤에 마이크 권한을 따로 물어봐요.
        </Text>
        <View className="mt-6 gap-2">
          <Cta
            onPress={() => {
              toggleConsent('voice');
              setPerm(false);
              showToast('음성 대화를 켰어요');
              // iOS는 모달이 닫히는 중에 다음 모달(마이크 권한 시트)을 띄우지 못해 닫힌 뒤에 연다
              timers.current.push(setTimeout(openVoice, 350));
            }}>
            동의하고 켜기
          </Cta>
          <Cta tone="fill" onPress={() => setPerm(false)}>
            키보드로 할게요
          </Cta>
        </View>
      </Sheet>
    </View>
  );
}

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? '오늘'
    : `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

/** 지난 대화 목록: 누르면 이어서 묻고, 휴지통으로 지운다 */
function ConversationList({
  visible,
  currentId,
  onOpen,
}: {
  visible: boolean;
  currentId: number | null;
  onOpen: (id: number) => void;
}) {
  const query = useConversations(visible);
  const del = useDeleteConversation();
  const showToast = useStore((s) => s.showToast);
  const items: ConversationSummary[] = (query.data?.pages ?? []).flatMap((p) => p.items);
  const confirmDelete = (c: ConversationSummary) =>
    Alert.alert('대화를 지울까요?', '지운 대화는 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '지우기',
        style: 'destructive',
        onPress: () =>
          del.mutate(c.conversationId, {
            onSuccess: () => showToast('대화를 지웠어요'),
            onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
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
          아직 지난 대화가 없어요
        </Text>
      ) : (
        items.map((c) => (
          <View key={c.conversationId} className="flex-row items-start">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: c.conversationId === currentId }}
              onPress={() => onOpen(c.conversationId)}
              className="min-w-0 flex-1 flex-row items-start gap-3 rounded-inset px-1 py-3 active:bg-inset">
              <IconDot name="bubble" size={36} />
              <View className="min-w-0 flex-1">
                <View className="flex-row justify-between gap-2">
                  <Text weight="medium" numberOfLines={1} className="shrink">
                    {c.title}
                  </Text>
                  <Text variant="meta" tone="text3" className="shrink-0">
                    {dayLabel(c.lastMessageAt)}
                  </Text>
                </View>
                <Text variant="sub" tone="text3" numberOfLines={1}>
                  {c.lastMessagePreview}
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="대화 지우기"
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
            {query.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
          </Text>
        </Pressable>
      )}
      <Text variant="meta" tone="text3" className="mt-3 px-1">
        대화는 90일 동안 보관돼요. 음성은 글로 바꾼 뒤 바로 지워요.
      </Text>
    </View>
  );
}
