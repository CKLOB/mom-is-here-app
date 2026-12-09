import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Check,
  Cta,
  Icon,
  ListCard,
  Note,
  Screen,
  StepCard,
  Text,
  type IconName,
} from '@/shared/ui';

import { CallRing, Rise } from './call-motion';

/* 엄빠 AI 음성 통화: 누구와 통화 → 연결(AI 안내) → 통화(실시간 자막 · 끊고 말하기) → 통화 요약 */
const SCRIPT: ['me' | 'ai', string][] = [
  ['ai', '여보세요, 한국아. 퇴근했어?'],
  ['me', '응 방금 왔어. 저녁 뭐 먹지?'],
  ['ai', '냉장고에 계란이랑 김치 있잖아. 김치볶음밥 어때? 10분이면 돼.'],
  ['me', '좋아. 아 그리고 내일 뭐 있었지?'],
  [
    'ai',
    '내일은 오전 10시 치과 예약이야. 그리고 우유 산 지 일주일 됐으니까 마시기 전에 날짜 한번 봐.',
  ],
  ['me', '알겠어, 고마워!'],
];
const SUMMARY = [
  ['내일 10:00 치과 예약', '일정 · 캘린더에 있어요'],
  ['우유 날짜 확인하기', '장보기 기록 · 산 지 7일'],
  ['김치볶음밥 재료', '계란 · 김치 · 대파 — 집에 있어요'],
];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

type Who = 'basic' | 'mom' | 'dad';
const WHO: Record<Who, { name: string; sub: string }> = {
  basic: { name: '엄빠 AI', sub: '기본 AI · 기본 합성 음성' },
  mom: { name: '엄마 AI', sub: '엄마가 승인한 말투 · 기본 합성 음성' },
  dad: { name: '아빠 AI', sub: '인터뷰 12/20 · 아직 쓸 수 없어요' },
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/parents'));

export function CallPage() {
  const insets = useSafeAreaInsets();
  const consents = useStore((s) => s.consents);
  const cloneOff = useStore((s) => s.cloneOff);
  const showToast = useStore((s) => s.showToast);
  const mic = usePermission('mic');
  const [who, setWho] = useState<Who>('basic');
  const [phase, setPhase] = useState<'pick' | 'ring' | 'talk' | 'end'>('pick');
  const [sec, setSec] = useState(0);
  const [line, setLine] = useState(0);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [speaker, setSpeaker] = useState(true);
  const [picked, setPicked] = useState(SUMMARY.map(([t]) => t));
  const voiceLabel =
    consents.voiceClone && who === 'mom' ? '엄마가 동의한 합성 음성' : '기본 합성 음성';

  useEffect(() => {
    if (phase === 'ring') {
      const t = setTimeout(() => setPhase('talk'), 1800);
      return () => clearTimeout(t);
    }
    if (phase !== 'talk') return;
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    const l = setInterval(() => setLine((n) => Math.min(SCRIPT.length - 1, n + 1)), 2600);
    return () => {
      clearInterval(t);
      clearInterval(l);
    };
  }, [phase]);

  if (phase === 'pick')
    return (
      <Screen
        header={<AppBar title="AI 통화" onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta
              icon="phoneFill"
              onPress={() =>
                mic.request(
                  () => setPhase('ring'),
                  () => router.replace('/parents'),
                )
              }>
              {`${WHO[who].name}와 통화하기`}
            </Cta>
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title="누구와 통화할까요?"
          sub="앱 안에서만 하는 AI 통화예요. 실제 전화번호로 걸거나 먼저 전화하지 않아요."
        />
        <ListCard className="mt-3">
          {(Object.keys(WHO) as Who[]).map((k, i) => {
            const disabled = k === 'dad' || (k === 'mom' && cloneOff.includes('mom'));
            return (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityState={{ disabled, selected: who === k }}
                disabled={disabled}
                onPress={() => setWho(k)}
                className={cn(
                  'flex-row items-center gap-3.5 px-5 py-4 active:bg-inset',
                  disabled && 'opacity-40',
                  // ds-ok: 리스트 행 구분선
                  i > 0 && 'border-t border-divider',
                )}>
                {k === 'basic' ? (
                  <Avatar name="엄빠" ai size={40} />
                ) : (
                  <Avatar name={k === 'mom' ? '엄마' : '아빠'} size={40} />
                )}
                <View className="min-w-0 flex-1">
                  <Text weight="medium">{WHO[k].name}</Text>
                  <Text variant="sub" tone="text3">
                    {k === 'mom' && cloneOff.includes('mom') ? '클론이 꺼져 있어요' : WHO[k].sub}
                  </Text>
                </View>
                <Check
                  on={who === k}
                  onPress={() => !disabled && setWho(k)}
                  label={`${WHO[k].name} 고르기`}
                />
              </Pressable>
            );
          })}
        </ListCard>
        <Note className="mt-3">
          통화는 녹음하지 않아요. 대화는 글로만 남고, 목소리는 바로 지워요. 필요한 할 일은 끝난 뒤
          내가 고른 것만 추가돼요.
        </Note>
        {mic.sheet}
      </Screen>
    );

  if (phase === 'end')
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            <View className="gap-2">
              <Cta
                disabled={!picked.length}
                onPress={() => {
                  showToast(`${picked.length}개를 할 일에 추가했어요`);
                  router.replace('/');
                }}>
                할 일에 추가하기
              </Cta>
              <Cta tone="fill" onPress={goBack}>
                추가하지 않고 닫기
              </Cta>
            </View>
          </BottomCTA>
        }>
        <StepCard
          art="list"
          title="통화에서 나온 걸 정리했어요"
          sub={`${WHO[who].name} · ${fmt(Math.max(sec, 1))} · 녹음 안 함 · 목소리는 바로 지웠어요`}
        />
        <ListCard className="mt-3">
          {SUMMARY.map(([t, d], i) => {
            const on = picked.includes(t);
            return (
              <View
                key={t}
                className={cn(
                  'flex-row items-center gap-3.5 px-5 py-4',
                  // ds-ok: 리스트 행 구분선
                  i > 0 && 'border-t border-divider',
                )}>
                <Check
                  on={on}
                  label={t}
                  onPress={() => setPicked(on ? picked.filter((x) => x !== t) : [...picked, t])}
                />
                <View className="flex-1">
                  <Text weight="medium">{t}</Text>
                  <Text variant="sub" tone="text3">
                    {d}
                  </Text>
                </View>
              </View>
            );
          })}
        </ListCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          고른 것만 할 일에 들어가요. 안 고르면 아무것도 저장하지 않아요.
        </Text>
      </Screen>
    );

  const shown = SCRIPT.slice(Math.max(0, line - 1), line + 1);
  const aiTalking = phase === 'talk' && SCRIPT[line][0] === 'ai';
  const btn = (icon: IconName, label: string, on: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className="flex-1 items-center gap-2 active:opacity-70">
      <View
        className={cn(
          'size-16 items-center justify-center rounded-chip',
          on ? 'bg-chip-on' : 'bg-card',
        )}>
        <Icon name={icon} size={26} className={on ? 'text-on-accent' : 'text-text-1'} />
      </View>
      <Text variant="sub" tone="text2">
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-4 pt-6"
        showsVerticalScrollIndicator={false}>
        <View className="items-center rounded-card bg-card px-5 pb-6 pt-8">
          <View>
            {phase === 'talk' && !muted && <CallRing />}
            {who === 'basic' ? (
              <Avatar name="엄빠" ai size={112} />
            ) : (
              <Avatar name="엄마" size={112} />
            )}
          </View>
          <Text variant="title" className="mt-5 text-center" accessibilityRole="header">
            {WHO[who].name}
          </Text>
          <Text
            variant="sub"
            tone="text3"
            className="mt-0.5 text-center"
            accessibilityLiveRegion="polite">
            {phase === 'ring' ? '연결하는 중…' : fmt(sec)}
          </Text>
          <Text variant="meta" tone="text3" className="mt-3 text-center">
            AI와 통화 중 · 실제 부모가 아니에요 · {voiceLabel}
          </Text>
        </View>

        <View className="mt-4 min-h-[132px] gap-2.5" accessibilityLiveRegion="polite">
          {phase === 'ring' && (
            <Note>
              {`“안녕, 나는 ${WHO[who].name}야. 실제 사람이 아니라 AI고, 이 통화는 녹음하지 않아.”`}
            </Note>
          )}
          {captions &&
            phase === 'talk' &&
            shown.map(([w, t], i) => (
              <Rise
                key={line + '-' + i}
                className={cn(
                  'flex-row',
                  w === 'me' && 'justify-end',
                  i === 0 && shown.length > 1 && 'opacity-50',
                )}>
                <View
                  className={cn(
                    'max-w-[82%] rounded-card px-4 py-3',
                    w === 'ai' ? 'rounded-tl-tag bg-card' : 'rounded-br-tag bg-toast',
                  )}>
                  <Text tone={w === 'ai' ? 'text1' : 'onAccent'}>{t}</Text>
                </View>
              </Rise>
            ))}
        </View>

        <View className="mt-4 h-9 flex-row justify-center">
          {aiTalking && !muted && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLine(Math.min(SCRIPT.length - 1, line + 1));
                showToast('말을 멈추고 들을게');
              }}
              // ds-ok: 외곽선 칩 (웹 inset 1px hairline)
              className="h-9 flex-row items-center gap-1.5 rounded-chip border border-hairline px-3.5 active:opacity-60">
              <Icon name="microphone" size={14} className="text-text-2" />
              <Text variant="sub" weight="medium" tone="text2">
                말하면 멈추고 들어요 · 끊고 말하기
              </Text>
            </Pressable>
          )}
        </View>

        <View className="mt-auto flex-row gap-4 pb-2 pt-6">
          {btn(
            muted ? 'microphoneSlash' : 'microphone',
            muted ? '음소거 됨' : '음소거',
            muted,
            () => setMuted(!muted),
          )}
          {btn('bubble', '자막', captions, () => setCaptions(!captions))}
          {btn('megaphone', '스피커', speaker, () => setSpeaker(!speaker))}
        </View>
      </ScrollView>
      <BottomCTA>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPhase('end')}
          className="h-[52px] w-full flex-row items-center justify-center gap-1.5 rounded-cta bg-accent active:bg-accent-press">
          <View className="rotate-[135deg]">
            <Icon name="phoneFill" size={20} className="text-on-accent" />
          </View>
          <Text weight="semibold" tone="onAccent">
            통화 끝내기
          </Text>
        </Pressable>
      </BottomCTA>
    </View>
  );
}
