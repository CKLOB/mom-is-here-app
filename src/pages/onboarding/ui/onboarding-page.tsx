import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useUpdateAiStyle } from '@/entities/ai-style';
import { regions, useRegionLabel, useStore, useStyles } from '@/entities/demo';
import { completeOnboarding, useMyProfile, useUpdateDisplayName } from '@/entities/member';
import { createStarterRoutines, useRefreshRoutines, type StarterRoutine } from '@/entities/routine';
import { useOnboardingDraft } from '../model/draft';
import { InviteSheet } from '@/features/invite';
import { LoginCancelled, LoginUnavailable, signIn } from '@/features/auth';
import { toAiStyleCode } from '@/features/settings-sync';
import { usePermission } from '@/features/permission';
import { requestPushPermission } from '@/features/push-token';
import { motion } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

const AREAS = ['집안일', '요리', '장보기', '일정', '세탁', '청소', '돈 관리', '건강'] as const;
const AREA_ROWS = [AREAS.slice(0, 4), AREAS.slice(4)];
const LAUNDRY_MIN = 1;
const LAUNDRY_MAX = 30;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;
const WEEKDAY = {
  월: 'MONDAY',
  화: 'TUESDAY',
  수: 'WEDNESDAY',
  목: 'THURSDAY',
  금: 'FRIDAY',
  토: 'SATURDAY',
  일: 'SUNDAY',
} as const;

const STEP_ART: IllustName[] = ['house', 'list', 'bubble', 'calendar', 'heart'];
const INVITEES = ['부모님', '형제자매', '친구'] as const;

const LOGIN_PROVIDERS = SOCIAL_PROVIDERS.filter((p) => p !== 'apple' || Platform.OS !== 'android');

const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

export function OnboardingPage() {
  const t = useT(messages);
  const styles = useStyles();
  const regionLabel = useRegionLabel();
  const params = useLocalSearchParams<{ step?: string }>();
  const tall = useWindowDimensions().height >= 740;
  const finish = useStore((s) => s.finishOnboarding);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);
  const login = async (p: SocialProvider) => {
    if (busy) return;
    setBusy(true);
    try {
      const { newMember, onboarded } = await signIn(p);
      if (!onboarded) {
        set({ loginProvider: p });
        if (!newMember) showToast(t.resumeSignup);
        router.push('/auth');
      } else {
        set({ loginProvider: p, onboarded: true });
        router.replace('/');
      }
    } catch (e) {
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
            ? t.loginFailedDev(reason)
            : t.loginFailed,
      );
    } finally {
      setBusy(false);
    }
  };
  const step = Number(params.step) || 0;
  const [invite, setInvite] = useState<string | null>(null);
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
  const refreshRoutines = useRefreshRoutines();
  const saveRoutines = () => {
    const weekdays = DAYS.filter((d) => trash.includes(d)).map((d) => WEEKDAY[d]);
    const routines: StarterRoutine[] = [
      { name: t.laundryRoutine, category: 'LAUNDRY', initialCycleDays: laundry },
    ];
    if (weekdays.length) routines.push({ name: t.trashRoutine, category: 'RECYCLING', weekdays });
    return createStarterRoutines(routines).then(
      () => true,
      () => false,
    );
  };
  const finishing = useRef(false);
  const go = async () => {
    if (finishing.current) return;
    finishing.current = true;
    if (name.trim() && name.trim() !== profile?.displayName)
      await updateName.mutateAsync(name.trim()).catch(() => {});
    set({ region });
    await putStyle.mutateAsync(toAiStyleCode(style)).catch(() => {});
    const routinesSaved = await saveRoutines();
    void refreshRoutines();
    await completeOnboarding().catch(() => {});
    finish(style, areas);
    useOnboardingDraft.getState().reset();
    if (!routinesSaved) showToast(t.routinesFailed);
    router.replace('/');
  };
  const done = () =>
    push.request(async () => {
      await requestPushPermission();
      await go();
    }, go);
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
        <View className="px-1">
          <Logo />
        </View>
        <Text variant="display" weight="extrabold" className="mt-3 px-1">
          {t.headline}
        </Text>
        <View className="mx-1 mt-6 rounded-card bg-card px-5 pb-3 pt-2">
          {tall && (
            <View className="items-center">
              <Illust name="house" size={104} glow />
            </View>
          )}
          {t.intro.map(([title, d], i) => (
            // ds-ok: 리스트 행 구분선
            <View key={title} className={cn('py-3.5', i > 0 && 'border-t border-divider')}>
              <Text weight="medium">{title}</Text>
              <Text variant="sub" tone="text3">
                {d}
              </Text>
            </View>
          ))}
        </View>
      </Screen>
    );

  const [curTitle, curSub] = t.steps[step - 1];

  return (
    <Screen
      scroll={step === 1 || step > 3}
      header={
        <View className="h-14 flex-row items-center gap-2 px-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.back}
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
              {t.next}
            </Cta>
          ) : (
            <View className="gap-2">
              <Cta onPress={done}>{t.start}</Cta>
              <Cta tone="fill" onPress={done}>
                {t.later}
              </Cta>
            </View>
          )}
        </BottomCTA>
      }>
      <>
        <StepCard art={STEP_ART[step - 1]} title={curTitle} sub={curSub}>
          {step === 1 && (
            <View>
              <Field
                label={t.name}
                value={name}
                onChangeText={setName}
                maxLength={50}
                placeholder={t.name}
                returnKeyType="done"
              />
              <Text variant="meta" tone="text3" className="mb-2 mt-5">
                {t.region}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {regions.map((d) => (
                  <Pill key={d} size="md" on={region === d} onPress={() => setRegion(d)}>
                    {regionLabel(d)}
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
                      {t.areas[a]}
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
                  {t.laundry}
                </Text>
                <View className="mt-2">
                  <NumberStepper
                    value={laundry}
                    onChange={setLaundry}
                    min={LAUNDRY_MIN}
                    max={LAUNDRY_MAX}
                    unit={t.laundryUnit}
                    caption={t.laundryCaption}
                    decLabel={t.laundryDec}
                    incLabel={t.laundryInc}
                  />
                </View>
              </View>
              <View>
                <Text variant="meta" tone="text3">
                  {t.trash}
                </Text>
                <View className="mt-2 flex-row gap-1.5">
                  {DAYS.map((d) => (
                    <Cell key={d} on={trash.includes(d)} onPress={() => setTrash(toggle(trash, d))}>
                      {t.days[d]}
                    </Cell>
                  ))}
                </View>
              </View>
            </View>
          )}

          {step === 5 && (
            <View className="gap-2">
              {INVITEES.map((w) => (
                <Pressable
                  key={w}
                  accessibilityRole="button"
                  accessibilityLabel={t.inviteLabel(t.invitees[w])}
                  onPress={() => setInvite(w)}
                  className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3 active:opacity-70">
                  <Text weight="medium">{t.invitees[w]}</Text>
                  <View className="h-9 items-center justify-center rounded-chip bg-accent-soft px-4">
                    <Text variant="sub" weight="medium" tone="accentInk">
                      {t.invite}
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
