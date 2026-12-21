import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useUpdateAiStyle } from '@/entities/ai-style';
import { regions, styles, useStore } from '@/entities/demo';
import { completeOnboarding, useMyProfile, useUpdateDisplayName } from '@/entities/member';
import { useOnboardingDraft } from '../model/draft';
import { InviteSheet } from '@/features/invite';
import { LoginCancelled, LoginUnavailable, signIn } from '@/features/auth';
import { toAiStyleCode } from '@/features/settings-sync';
import { usePermission } from '@/features/permission';
import { requestPushPermission } from '@/features/push-token';
import { motion } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import {
  Avatar,
  BottomCTA,
  Cta,
  Field,
  Icon,
  Illust,
  Logo,
  NumberStepper,
  Pill,
  PressableScale,
  Screen,
  SOCIAL_PROVIDERS,
  SocialButton,
  type SocialProvider,
  StepBar,
  StepCard,
  Text,
  type IllustName,
} from '@/shared/ui';

const AREAS = ['집안일', '요리', '장보기', '일정', '세탁', '청소', '돈 관리', '건강'];
// 한 줄에 4개씩, 같은 너비로 채운다
const AREA_ROWS = [AREAS.slice(0, 4), AREAS.slice(4)];
// 빨래 주기는 1일부터 30일까지 고른다
const LAUNDRY_MIN = 1;
const LAUNDRY_MAX = 30;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

const INTRO: [string, string][] = [
  ['오늘 할 일을 먼저 알려줘요', '일정 · 날씨 · 집안일 기록을 보고'],
  ['모르는 건 바로 물어봐요', '요리 · 세탁 · 청소 생활 질문'],
  ['가족 노하우는 원할 때만', '부모 등록 없이도 모든 기능을 써요'],
];

const STEP: { art: IllustName; title: string; sub: string }[] = [
  {
    art: 'house',
    title: '어떻게 불러드릴까요?',
    sub: '가족에게 보이는 이름이에요. 날씨를 볼 지역도 골라 주세요',
  },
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
  const showToast = useStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);
  // 공급자 SDK 로그인 → server 로그인. 처음이면 약관 동의로, 이미 가입했으면 바로 홈으로 간다
  const login = async (p: SocialProvider) => {
    if (busy) return;
    setBusy(true);
    try {
      const { newMember, onboarded } = await signIn(p);
      // 서버가 온보딩 완료를 기억한다. 가입은 했지만 끝내지 않고 나갔던 계정이면 이어서 진행한다
      if (!onboarded) {
        set({ loginProvider: p });
        if (!newMember) showToast('가입을 이어서 진행해요');
        router.push('/auth');
      } else {
        set({ loginProvider: p, onboarded: true });
        router.replace('/');
      }
    } catch (e) {
      // 취소로 분류된 오류도 개발 중에는 원인을 볼 수 있게 남긴다
      if (e instanceof LoginCancelled) {
        if (__DEV__) console.warn(`[login:${p}] cancelled`, e.original ?? '');
        return;
      }
      if (__DEV__) console.warn(`[login:${p}]`, e);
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
  const step = Number(params.step) || 0;
  const [invite, setInvite] = useState<string | null>(null);
  // 단계마다 화면이 따로라서 고른 값은 store에 둔다
  const {
    name,
    region,
    areas,
    style,
    laundry,
    trash,
    setName,
    setRegion,
    setAreas,
    setStyle,
    setLaundry,
    setTrash,
  } = useOnboardingDraft();
  const profile = useMyProfile().data;
  const updateName = useUpdateDisplayName();
  const push = usePermission('push');
  const putStyle = useUpdateAiStyle();
  const go = async () => {
    // 홈으로 가면 서버 값을 먼저 불러오므로, 고른 이름과 말투를 서버에 먼저 저장한다
    if (name.trim() && name.trim() !== profile?.displayName)
      await updateName.mutateAsync(name.trim()).catch(() => {});
    set({ region });
    await putStyle.mutateAsync(toAiStyleCode(style)).catch(() => {});
    // 끝냈다고 서버에 남겨야 다른 기기·재설치 뒤에도 온보딩을 다시 하지 않는다
    await completeOnboarding().catch(() => {});
    finish(style, areas);
    useOnboardingDraft.getState().reset();
    router.replace('/');
  };
  // "계속하기"를 누르면 홈으로 넘어가기 전에 휴대폰 알림 권한 창을 바로 띄운다
  const done = () =>
    push.request(async () => {
      await requestPushPermission();
      await go();
    }, go);
  // 약관 → 설문 1~4단계가 화면으로 쌓이므로 뒤로 가기·스와이프는 이전 화면으로 간다
  const back = () => (router.canGoBack() ? router.back() : router.replace('/auth'));
  const next = () => router.push({ pathname: '/onboarding', params: { step: String(step + 1) } });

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
      // 이름·지역 단계는 키보드가 올라오고, 루틴·초대는 내용이 길 수 있다. 나머지는 한 화면에 들어간다
      scroll={step === 1 || step > 3}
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
            {[1, 2, 3, 4, 5].map((i) => (
              <StepBar key={i} on={i <= step} />
            ))}
          </View>
        </View>
      }
      footer={
        <BottomCTA>
          {step < 5 ? (
            <Cta
              disabled={(step === 1 && !name.trim()) || (step === 2 && !areas.length)}
              onPress={next}>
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
      <>
        <StepCard art={cur.art} title={cur.title} sub={cur.sub}>
          {step === 1 && (
            <View>
              <Field
                label="이름"
                value={name}
                onChangeText={setName}
                maxLength={50}
                placeholder="이름"
                returnKeyType="done"
              />
              <Text variant="meta" tone="text3" className="mb-2 mt-5">
                날씨 볼 지역
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {regions.map((d) => (
                  <Pill key={d} size="md" on={region === d} onPress={() => setRegion(d)}>
                    {d}
                  </Pill>
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View className="gap-2">
              {AREA_ROWS.map((row) => (
                <View key={row[0]} className="flex-row gap-2">
                  {row.map((a) => (
                    <Pill
                      key={a}
                      size="md"
                      fill
                      on={areas.includes(a)}
                      onPress={() => setAreas(toggle(areas, a))}>
                      {a}
                    </Pill>
                  ))}
                </View>
              ))}
            </View>
          )}

          {step === 3 && (
            <View className="gap-2.5">
              {styles.map((st) => {
                const on = style === st.id;
                return (
                  <PressableScale
                    key={st.id}
                    accessibilityRole="radio"
                    scaleTo={0.98}
                    accessibilityState={{ selected: on }}
                    onPress={() => setStyle(st.id)}
                    className={cn('w-full rounded-inset px-4 py-3.5', on ? 'bg-fill' : 'bg-inset')}>
                    <View className="flex-row items-center gap-3">
                      <View className="flex-1">
                        <Text weight="semibold">{st.name}</Text>
                        <Text variant="sub" tone="text3" className="mt-0.5">
                          {st.desc}
                        </Text>
                      </View>
                      <View
                        className={cn(
                          'size-6 items-center justify-center rounded-chip',
                          // ds-ok: 라디오 원 외곽선 (Check와 같은 모양)
                          on ? 'bg-accent' : 'border-2 border-control',
                        )}>
                        {on && <Icon name="checkThick" size={16} className="text-on-accent" />}
                      </View>
                    </View>
                    {on && (
                      <Animated.View entering={FadeInDown.duration(motion.rise)}>
                        <View className="mt-3 flex-row items-start gap-2 rounded-card bg-card px-3 py-2.5">
                          <Avatar name="엄빠" ai size={24} />
                          <Text variant="sub" tone="text2" className="flex-1">
                            {st.sample}
                          </Text>
                        </View>
                      </Animated.View>
                    )}
                  </PressableScale>
                );
              })}
            </View>
          )}

          {step === 4 && (
            <View className="gap-5">
              <View>
                <Text variant="meta" tone="text3">
                  빨래는 며칠에 한 번?
                </Text>
                <View className="mt-2">
                  <NumberStepper
                    value={laundry}
                    onChange={setLaundry}
                    min={LAUNDRY_MIN}
                    max={LAUNDRY_MAX}
                    unit="일"
                    caption="에 한 번"
                    decLabel="하루 줄이기"
                    incLabel="하루 늘리기"
                  />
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

          {step === 5 && (
            <View className="gap-2">
              {['부모님', '형제자매', '친구'].map((t) => (
                <Pressable
                  key={t}
                  accessibilityRole="button"
                  accessibilityLabel={`${t} 초대`}
                  onPress={() => setInvite(t)}
                  className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3 active:opacity-70">
                  <Text weight="medium">{t}</Text>
                  <View className="h-9 items-center justify-center rounded-chip bg-accent-soft px-4">
                    <Text variant="sub" weight="medium" tone="accentInk">
                      초대
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </StepCard>
      </>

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
