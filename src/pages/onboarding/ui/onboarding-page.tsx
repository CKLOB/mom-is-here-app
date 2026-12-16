import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useUpdateAiStyle } from '@/entities/ai-style';
import { styles, useStore, type StyleId } from '@/entities/demo';
import { InviteSheet } from '@/features/invite';
import { LoginCancelled, LoginUnavailable, signIn } from '@/features/auth';
import { toAiStyleCode } from '@/features/settings-sync';
import { usePermission } from '@/features/permission';
import { motion } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import {
  Avatar,
  BottomCTA,
  Cta,
  Icon,
  Illust,
  Logo,
  Pill,
  PressableScale,
  Screen,
  SOCIAL_PROVIDERS,
  SocialButton,
  type SocialProvider,
  StepBar,
  StepCard,
  StepSwap,
  Text,
  type IllustName,
} from '@/shared/ui';

const AREAS = ['집안일', '요리', '장보기', '일정', '세탁', '청소', '돈 관리', '건강'];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

const INTRO: [string, string][] = [
  ['오늘 할 일을 먼저 알려줘요', '일정 · 날씨 · 집안일 기록을 보고'],
  ['모르는 건 바로 물어봐요', '요리 · 세탁 · 청소 생활 질문'],
  ['가족 노하우는 원할 때만', '부모 등록 없이도 모든 기능을 써요'],
];

const STEP: { art: IllustName; title: string; sub: string }[] = [
  { art: 'list', title: '어떤 도움이 필요해요?', sub: '고른 것부터 먼저 챙길게요' },
  { art: 'bubble', title: '어떤 말투가 편해요?', sub: '비난하거나 창피 주는 말은 쓰지 않아요' },
  {
    art: 'calendar',
    title: '생활 루틴을 알려줘요',
    sub: '대충 맞아도 괜찮아요. 기록 보면서 맞춰갈게요',
  },
  { art: 'heart', title: '가까운 사람을 초대할까요?', sub: '선택이에요. 안 해도 모든 기능을 써요' },
];

// Apple 로그인은 iOS(와 웹 미리보기)에만. Android는 카카오·Google
const LOGIN_PROVIDERS = SOCIAL_PROVIDERS.filter((p) => p !== 'apple' || Platform.OS !== 'android');

const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

export function OnboardingPage() {
  const params = useLocalSearchParams<{ step?: string }>();
  const tall = useWindowDimensions().height >= 740;
  const finish = useStore((s) => s.finishOnboarding);
  const set = useStore((s) => s.set);
  const pendingOnboarding = useStore((s) => s.pendingOnboarding);
  const showToast = useStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);
  // 공급자 SDK 로그인 → server 로그인. 처음이면 약관 동의로, 이미 가입했으면 바로 홈으로 간다
  const login = async (p: SocialProvider) => {
    if (busy) return;
    setBusy(true);
    try {
      const { newMember, memberId } = await signIn(p);
      // 가입은 했지만 약관·온보딩을 끝내지 않고 나갔던 계정이면 이어서 진행한다
      const resume = !newMember && !!memberId && pendingOnboarding === memberId;
      if (newMember || resume) {
        set({ loginProvider: p, pendingOnboarding: memberId });
        if (resume) showToast('가입을 이어서 진행해요');
        router.push('/auth');
      } else {
        set({ loginProvider: p, onboarded: true });
        router.replace('/');
      }
    } catch (e) {
      if (e instanceof LoginCancelled) return;
      console.warn(`[login:${p}]`, e);
      const reason = e instanceof Error ? e.message : String(e);
      showToast(
        e instanceof LoginUnavailable
          ? e.message
          : __DEV__
            ? `로그인 실패: ${reason}`
            : '로그인하지 못했어요. 다시 시도해 주세요',
      );
    } finally {
      setBusy(false);
    }
  };
  const [step, setStep] = useState(() => Number(params.step) || 0);
  const [invite, setInvite] = useState<string | null>(null);
  const [areas, setAreas] = useState(['집안일', '요리', '일정']);
  const [style, setStyle] = useState<StyleId>('gentle');
  const [laundry, setLaundry] = useState(7);
  const [trash, setTrash] = useState(['화', '금']);
  const push = usePermission('push');
  const putStyle = useUpdateAiStyle();
  const go = async () => {
    // 홈으로 가면 서버 값을 먼저 불러오므로, 고른 말투를 서버에 먼저 저장한다
    await putStyle.mutateAsync(toAiStyleCode(style)).catch(() => {});
    finish(style, areas);
    router.replace('/');
  };
  const done = () => push.request(go, go);
  const back = () => setStep((s) => Math.max(0, s - 1));

  // 안드로이드 뒤로 버튼은 화면을 닫지 않고 이전 단계로
  const first = step === 0;
  useEffect(() => {
    if (first) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep((s) => Math.max(0, s - 1));
      return true;
    });
    return () => sub.remove();
  }, [first]);

  if (step === 0)
    return (
      <Screen
        scroll={false}
        contentClassName="pt-6"
        footer={
          <BottomCTA>
            <View className="gap-2">
              {LOGIN_PROVIDERS.map((p) => (
                <SocialButton key={p} provider={p} onPress={() => login(p)} />
              ))}
            </View>
          </BottomCTA>
        }>
        {/* 웹은 좌우 20: Screen 기본 16 + 4 */}
        <View className="px-1">
          <Logo />
        </View>
        <Text variant="display" weight="extrabold" className="mt-3 px-1">
          {'혼자 살아도,\n다 혼자 할 필요는 없어'}
        </Text>
        <View className="mx-1 mt-6 rounded-card bg-card px-5 pb-3 pt-2">
          {/* 스크롤 없이 한 화면에 담으려고, 낮은 화면에서는 일러스트를 뺀다 */}
          {tall && (
            <View className="items-center">
              <Illust name="house" size={104} glow />
            </View>
          )}
          {INTRO.map(([t, d], i) => (
            // ds-ok: 리스트 행 구분선
            <View key={t} className={cn('py-3.5', i > 0 && 'border-t border-divider')}>
              <Text weight="medium">{t}</Text>
              <Text variant="sub" tone="text3">
                {d}
              </Text>
            </View>
          ))}
        </View>
      </Screen>
    );

  const cur = STEP[step - 1];

  return (
    <Screen
      header={
        <View className="h-14 flex-row items-center gap-2 px-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="이전"
            onPress={back}
            className="size-11 items-center justify-center active:opacity-60">
            <Icon name="chevronLeft" size={24} />
          </Pressable>
          <View className="mr-5 flex-1 flex-row gap-1">
            {[1, 2, 3, 4].map((i) => (
              <StepBar key={i} on={i <= step} />
            ))}
          </View>
        </View>
      }
      footer={
        <BottomCTA>
          {step < 4 ? (
            <Cta disabled={step === 1 && !areas.length} onPress={() => setStep(step + 1)}>
              다음
            </Cta>
          ) : (
            <View className="gap-2">
              <Cta onPress={done}>시작하기</Cta>
              <Cta tone="fill" onPress={done}>
                나중에 할게요
              </Cta>
            </View>
          )}
        </BottomCTA>
      }>
      <StepSwap step={step}>
        <StepCard art={cur.art} title={cur.title} sub={cur.sub}>
          {step === 1 && (
            <View className="flex-row flex-wrap gap-2">
              {AREAS.map((a) => (
                <Pill
                  key={a}
                  size="md"
                  on={areas.includes(a)}
                  onPress={() => setAreas(toggle(areas, a))}>
                  {a}
                </Pill>
              ))}
            </View>
          )}

          {step === 2 && (
            <View className="gap-2">
              {styles.map((st) => {
                const on = style === st.id;
                return (
                  <PressableScale
                    key={st.id}
                    accessibilityRole="radio"
                    scaleTo={0.98}
                    accessibilityState={{ selected: on }}
                    onPress={() => setStyle(st.id)}
                    className={cn(
                      // ds-ok: 선택 상태 외곽선 (웹 inset 1.5px), 안 고른 칸도 같은 두께로 자리를 잡아 둔다
                      'w-full rounded-inset border-[1.5px] bg-inset px-4 py-3.5',
                      on ? 'border-text-1' : 'border-transparent',
                    )}>
                    <View className="flex-row items-center justify-between">
                      <Text weight="medium">{st.name}</Text>
                      <Text variant="meta" tone="text3">
                        {st.desc}
                      </Text>
                    </View>
                    {on && (
                      <Animated.View
                        entering={FadeInDown.duration(motion.rise)}
                        style={{
                          marginTop: 12,
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 8,
                        }}>
                        <Avatar name="엄빠" ai size={24} />
                        <Text variant="sub" tone="text2" className="flex-1">
                          {st.sample}
                        </Text>
                      </Animated.View>
                    )}
                  </PressableScale>
                );
              })}
            </View>
          )}

          {step === 3 && (
            <View className="gap-5">
              <View>
                <Text variant="meta" tone="text3">
                  빨래는 며칠에 한 번?
                </Text>
                <View className="mt-2 flex-row gap-1.5">
                  {[3, 5, 7, 10, 14].map((d) => (
                    <Cell key={d} on={laundry === d} onPress={() => setLaundry(d)}>
                      {`${d}일`}
                    </Cell>
                  ))}
                </View>
              </View>
              <View>
                <Text variant="meta" tone="text3">
                  분리수거 배출 요일
                </Text>
                <View className="mt-2 flex-row gap-1.5">
                  {DAYS.map((d) => (
                    <Cell key={d} on={trash.includes(d)} onPress={() => setTrash(toggle(trash, d))}>
                      {d}
                    </Cell>
                  ))}
                </View>
              </View>
            </View>
          )}

          {step === 4 && (
            <View className="gap-2">
              {['부모님', '형제자매', '친구'].map((t) => (
                <View
                  key={t}
                  className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3">
                  <Text weight="medium">{t}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t} 초대`}
                    onPress={() => setInvite(t)}
                    hitSlop={8}
                    className="h-9 items-center justify-center rounded-chip bg-accent-soft px-4 active:opacity-70">
                    <Text variant="sub" weight="medium" tone="accentInk">
                      초대
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </StepCard>
      </StepSwap>

      <InviteSheet who={invite} onClose={() => setInvite(null)} />
      {push.sheet}
    </Screen>
  );
}

/** 루틴 단계의 고르는 칸 (한 줄을 똑같이 나눠 쓴다) */
function Cell({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      scaleTo={0.92}
      wrapStyle={{ flex: 1 }}
      className={cn(
        'h-11 flex-1 items-center justify-center rounded-inset',
        on ? 'bg-toast' : 'bg-fill',
      )}>
      <Text variant="sub" weight="medium" tone={on ? 'onAccent' : 'text2'}>
        {children}
      </Text>
    </PressableScale>
  );
}
