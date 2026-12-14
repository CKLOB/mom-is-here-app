import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MainHeader, pastChats, quickAsks, useStore } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import {
  Avatar,
  Cta,
  Icon,
  IconDot,
  Illust,
  KeyboardAvoid,
  PressableScale,
  Sheet,
  Text,
  TopTabs,
} from '@/shared/ui';

import { reply, type Persona } from '../model/reply';
import { ChatMessage, Rise } from './chat-message';
import { ReportSheet } from './report-sheet';
import { WaveBar } from './wave-bar';

const PERSONAS = [
  ['basic', '기본 엄빠 AI'],
  ['mom', '엄마 클론'],
] as const;

/** 메시지 id (렌더 밖에서 시각을 읽는다) */
const newId = (prefix: string) => prefix + Date.now();

export function ParentsPage() {
  const insets = useSafeAreaInsets();
  const { colors, type, font } = useTheme();
  const allChat = useStore((s) => s.chat);
  const pushChat = useStore((s) => s.pushChat);
  const removeChat = useStore((s) => s.removeChat);
  const consents = useStore((s) => s.consents);
  const toggleConsent = useStore((s) => s.toggleConsent);
  const showToast = useStore((s) => s.showToast);
  const demoState = useStore((s) => s.demoState);
  const setDemoState = useStore((s) => s.setDemoState);
  const setFeedback = useStore((s) => s.setFeedback);
  const newChat = useStore((s) => s.newChat);
  const cloneOff = useStore((s) => s.cloneOff);

  const [history, setHistory] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const chat = demoState === 'empty' ? allChat.filter((m) => !m.id.startsWith('m')) : allChat;
  const [perm, setPerm] = useState(false);
  const mic = usePermission('mic');
  const openVoice = () => mic.request(() => setVoice(true));
  const [persona, setPersona] = useState<Persona>('basic');
  const [text, setText] = useState('');
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);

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

  const send = (q: string) => {
    if (!q.trim()) return;
    pushChat({ id: newId('u'), from: 'me', text: q });
    setText('');
    answer(q);
  };
  const answer = (q: string) => {
    setTyping(true);
    const t = setTimeout(() => {
      const id = newId('a');
      if (useStore.getState().demoState === 'error') {
        pushChat({ id, from: 'ai', text: '', failed: q });
        setTyping(false);
        return;
      }
      pushChat({ id, from: 'ai', ...reply(q, persona) });
      setTyping(false);
      if (voice) setSpeaking(id);
    }, 900);
    timers.current.push(t);
  };

  const momOff = cloneOff.includes('mom');

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <MainHeader
        right={
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="AI 엄빠와 통화"
              onPress={() => router.push('/ai-call')}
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
      <TopTabs items={PERSONAS} value={persona} onChange={setPersona} />

      {/* 키보드가 올라오는 만큼 대화와 입력칸을 같은 프레임에 올린다 (하단 탭 높이는 KeyboardAvoid가 뺀다) */}
      <KeyboardAvoid>
        <ScrollView
          ref={scroll}
          className="flex-1"
          contentContainerClassName="gap-5 px-4 py-5"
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
                엄마 클론이 꺼져 있어서{' '}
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
                엄마가 직접 검토하고 승인한 말투와 노하우로 답하는{' '}
                <Text variant="sub" weight="semibold">
                  AI
                </Text>
                예요. 엄마가 실제로 한 말은 아니에요.
              </Text>
            </Rise>
          )}
          {chat.length === 0 && (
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
              key={m.id}
              m={m}
              speaking={speaking === m.id}
              onStopSpeaking={() => setSpeaking(null)}
              onReport={() => setReport(m.id)}
              onRetry={() => {
                removeChat(m.id);
                setDemoState('normal');
                answer(m.failed!);
              }}
            />
          ))}
          {typing && (
            <View className="flex-row items-center gap-2.5">
              <Avatar name="엄빠" ai size={32} />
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
                    {consents.voice
                      ? '버튼을 누르고 말해보세요'
                      : '설정에서 음성 이용에 동의해야 해요'}
                  </Text>
                )}
              </View>
              {listening && (
                <Text variant="sub" tone="text2" className="mt-1">
                  “패딩 세탁기에 돌려도 돼?”
                </Text>
              )}
              <View className="mt-3 w-full flex-row items-center justify-between px-6">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="키보드로"
                  onPress={() => {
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
                  accessibilityState={{ disabled: !consents.voice }}
                  disabled={!consents.voice}
                  onPress={() => {
                    if (listening) {
                      setListening(false);
                      send('패딩 세탁기에 돌려도 돼?');
                    } else {
                      setSpeaking(null);
                      setListening(true);
                    }
                  }}
                  className={cn(
                    'size-16 items-center justify-center rounded-chip',
                    listening ? 'bg-toast' : 'bg-accent',
                    !consents.voice && 'opacity-35',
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
                accessibilityState={{ disabled: !text.trim() }}
                disabled={!text.trim()}
                onPress={() => send(text)}
                className={cn(
                  'size-11 shrink-0 items-center justify-center rounded-cta',
                  text.trim() ? 'bg-accent active:bg-accent-press' : 'bg-muted',
                )}>
                <Icon
                  name="arrowUp"
                  size={20}
                  className={text.trim() ? 'text-on-accent' : 'text-text-off'}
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
              newChat();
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
        <View className="-mx-1 mt-4">
          {pastChats.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => {
                setHistory(false);
                showToast(`'${c.title}' 대화를 열어요`);
              }}
              className="flex-row items-start gap-3 rounded-inset px-1 py-3 active:bg-inset">
              <IconDot name="bubble" size={36} />
              <View className="min-w-0 flex-1">
                <View className="flex-row justify-between gap-2">
                  <Text weight="medium" numberOfLines={1} className="shrink">
                    {c.title}
                  </Text>
                  <Text variant="meta" tone="text3" className="shrink-0">
                    {c.when}
                  </Text>
                </View>
                <Text variant="sub" tone="text3" numberOfLines={1}>
                  {c.last}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
        <Text variant="meta" tone="text3" className="mt-3">
          대화는 90일 동안 보관돼요. 음성은 글로 바꾼 뒤 바로 지워요.
        </Text>
        <Cta
          tone="danger"
          className="mt-4"
          onPress={() => {
            newChat();
            setHistory(false);
            showToast('대화 기록을 모두 지웠어요');
          }}>
          대화 기록 모두 지우기
        </Cta>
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
