import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useUpdateConsent } from '@/entities/consent';
import { useRegisterVoice } from '@/entities/voice-clone';
import { LoginCancelled, reauthenticate } from '@/features/auth';
import { useMyParentName } from '@/features/parent-clone';
import { usePermission } from '@/features/permission';
import {
  MicDenied,
  requestMicPermission,
  SAMPLE_TYPE,
  useSampleRecorder,
} from '@/features/voice-sample';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Check,
  Cta,
  Field,
  Icon,
  IconDot,
  type IconName,
  ListCard,
  Note,
  Progress,
  Row,
  Screen,
  SectionTitle,
  SocialButton,
  StepCard,
  Text,
  useSocialLabel,
} from '@/shared/ui';

import { messages } from './messages';
import { WaveBars } from './wave-bars';

const MIN_LINE_SECONDS = 1;
const MIN_TOTAL_SECONDS = 11;
const MIN_FREE_SECONDS = 3;
const MAX_FREE_SECONDS = 180;

const STEP_ICONS = ['write', 'microphone', 'lock'] as const satisfies readonly IconName[];

const BIRTH = /^(\d{4})-(\d{2})-(\d{2})$/;
const validBirth = (v: string) => {
  const m = BIRTH.exec(v);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return (
    d.getFullYear() === Number(m[1]) &&
    d.getMonth() === Number(m[2]) - 1 &&
    d.getDate() === Number(m[3]) &&
    d.getTime() < Date.now()
  );
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
const goHome = () => router.replace('/parent');

export function ParentVoicePage() {
  const t = useT(messages);
  const socialLabel = useSocialLabel();
  const ME = useMyParentName();
  const showToast = useStore((s) => s.showToast);
  const mic = usePermission('mic');
  const [step, setStep] = useState<
    'intro' | 'consent' | 'record' | 'free' | 'verify' | 'making' | 'done'
  >('intro');
  const provider = useStore((s) => s.loginProvider) ?? 'kakao';
  const [agree, setAgree] = useState<number[]>([]);
  const [birth, setBirth] = useState('');
  const [line, setLine] = useState(0);
  const [rec, setRec] = useState<'idle' | 'on' | 'ok'>('idle');
  const [sampleUri, setSampleUri] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const recorder = useSampleRecorder();
  const consent = useUpdateConsent();
  const register = useRegisterVoice();
  const birthOk = validBirth(birth);

  const agreeAndRecord = () =>
    consent.mutate(
      { type: 'VOICE_CLONE', agreed: true },
      {
        onSuccess: () =>
          mic.request(async () => {
            if (await requestMicPermission()) return setStep('record');
            useStore.getState().setPerm('mic', 'denied');
            showToast(t.micDenied);
          }, goHome),
        onError: () => showToast(t.consentFailed),
      },
    );

  const toggleRec = async () => {
    if (rec === 'on') {
      if (recorder.stop(line) < MIN_LINE_SECONDS) {
        showToast(t.tooShort);
        return setRec('idle');
      }
      return setRec('ok');
    }
    try {
      await recorder.start();
      setRec('on');
    } catch (e) {
      showToast(e instanceof MicDenied ? e.message : t.recStartFailed);
    }
  };

  const nextLine = async () => {
    setRec('idle');
    if (line + 1 < t.readLines.length) return setLine(line + 1);
    if (recorder.total() < MIN_TOTAL_SECONDS) {
      recorder.reset();
      setLine(0);
      return showToast(t.totalTooShort);
    }
    setStep('free');
  };

  const free = t.readLines.length;

  const buildSample = async () => {
    if (rec === 'on') recorder.drop(free);
    setRec('idle');
    try {
      setSampleUri(await recorder.build());
      setStep('verify');
    } catch {
      showToast(t.buildFailed);
    }
  };

  const toggleFree = async () => {
    if (rec === 'on') {
      const seconds = recorder.stop(free);
      if (seconds < MIN_FREE_SECONDS || seconds > MAX_FREE_SECONDS) {
        recorder.drop(free);
        showToast(seconds < MIN_FREE_SECONDS ? t.freeTooShort : t.freeTooLong);
        return setRec('idle');
      }
      return setRec('ok');
    }
    try {
      await recorder.start();
      setRec('on');
    } catch (e) {
      showToast(e instanceof MicDenied ? e.message : t.recStartFailed);
    }
  };

  const skipFree = () => {
    recorder.drop(free);
    void buildSample();
  };

  const verifyAndRegister = async () => {
    if (!sampleUri) return;
    try {
      const reauth = await reauthenticate(provider);
      setFailure(null);
      setStep('making');
      register.mutate(
        {
          sampleUri,
          sampleType: SAMPLE_TYPE,
          reauthProvider: reauth.provider,
          reauthIdToken: reauth.idToken,
          birthDate: birth,
          selfVoiceConfirmed: agree.includes(0),
        },
        {
          onSuccess: () => {
            recorder.reset();
            setSampleUri(null);
            setStep('done');
          },
          onError: (e) => setFailure(e.message || t.makeFailed),
        },
      );
    } catch (e) {
      if (e instanceof LoginCancelled) return;
      showToast(e instanceof Error ? e.message : t.verifyFailed);
    }
  };

  const restart = () => {
    recorder.reset();
    setSampleUri(null);
    setFailure(null);
    setLine(0);
    setRec('idle');
    setStep('record');
  };

  if (step === 'making' || step === 'done')
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            {step === 'done' ? (
              <Cta onPress={goHome}>{t.home}</Cta>
            ) : failure ? (
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Cta tone="fill" onPress={restart}>
                    {t.reRecord}
                  </Cta>
                </View>
                <View className="flex-1">
                  <Cta onPress={() => setStep('verify')}>{t.retry}</Cta>
                </View>
              </View>
            ) : undefined}
          </BottomCTA>
        }>
        <View accessibilityLiveRegion="polite">
          <StepCard
            art="bubble"
            title={step === 'done' ? t.ready : failure ? t.makeFailed : t.making}
            sub={step === 'done' ? t.readySub(ME) : (failure ?? t.makingSub)}>
            {step === 'making' && !failure && <Progress value={0.6} />}
          </StepCard>
          {step === 'done' && (
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              {t.withdrawHint}
            </Text>
          )}
        </View>
      </Screen>
    );

  if (step === 'free')
    return (
      <Screen
        header={
          <View className="h-14 flex-row items-center gap-2 px-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.stop}
              onPress={() => {
                recorder.reset();
                goHome();
              }}
              className="size-11 items-center justify-center">
              <Icon name="close" size={24} />
            </Pressable>
          </View>
        }
        footer={
          <BottomCTA>
            {rec === 'ok' ? (
              <View className="flex-row gap-2">
                <View className="w-28 shrink-0">
                  <Cta
                    tone="fill"
                    onPress={() => {
                      recorder.drop(free);
                      setRec('idle');
                    }}>
                    {t.again}
                  </Cta>
                </View>
                <View className="flex-1">
                  <Cta onPress={buildSample}>{t.freeUse}</Cta>
                </View>
              </View>
            ) : (
              <View className="flex-row gap-2">
                {rec === 'idle' && (
                  <View className="w-28 shrink-0">
                    <Cta tone="fill" onPress={skipFree}>
                      {t.freeSkip}
                    </Cta>
                  </View>
                )}
                <View className="flex-1">
                  <Cta icon={rec === 'on' ? 'squareFill' : 'microphone'} onPress={toggleFree}>
                    {rec === 'on' ? t.freeDone : t.freeRecord}
                  </Cta>
                </View>
              </View>
            )}
          </BottomCTA>
        }>
        <StepCard art="bubble" title={t.freeTitle} sub={t.freeSub}>
          <Note>
            <View className="gap-1">
              {t.freeNotes.map((n) => (
                <Text key={n} variant="sub" tone="text2">
                  {n}
                </Text>
              ))}
            </View>
          </Note>
          <View
            className="mt-4 h-8 flex-row items-center justify-center gap-1"
            accessibilityLiveRegion="polite">
            {rec === 'on' ? (
              <WaveBars heights={[14, 26, 18, 30, 12, 22, 16]} />
            ) : (
              <Text variant="sub" tone="text3">
                {rec === 'ok' ? t.recorded : t.freePress}
              </Text>
            )}
          </View>
        </StepCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          {t.recNote}
        </Text>
      </Screen>
    );

  if (step === 'record')
    return (
      <Screen
        header={
          <View className="h-14 flex-row items-center gap-2 px-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.stop}
              onPress={() => {
                recorder.reset();
                goHome();
              }}
              className="size-11 items-center justify-center">
              <Icon name="close" size={24} />
            </Pressable>
            <View className="flex-1 flex-row items-center gap-3 pr-5">
              <Progress value={line / t.readLines.length} className="flex-1" />
              <Text variant="sub" weight="semibold" tone="text2">
                {line + 1}/{t.readLines.length}
              </Text>
            </View>
          </View>
        }
        footer={
          <BottomCTA>
            {rec === 'ok' ? (
              <View className="flex-row gap-2">
                <View className="w-28 shrink-0">
                  <Cta tone="fill" onPress={() => setRec('idle')}>
                    {t.again}
                  </Cta>
                </View>
                <View className="flex-1">
                  <Cta onPress={nextLine}>
                    {line + 1 < t.readLines.length ? t.nextLine : t.finish}
                  </Cta>
                </View>
              </View>
            ) : (
              <Cta icon={rec === 'on' ? 'squareFill' : 'microphone'} onPress={toggleRec}>
                {rec === 'on' ? t.doneReading : t.record}
              </Cta>
            )}
          </BottomCTA>
        }>
        <StepCard art="bubble" title={t.readTitle} sub={t.readSub}>
          <Note>
            <Text weight="medium">{t.readLines[line]}</Text>
          </Note>
          <View
            className="mt-4 h-8 flex-row items-center justify-center gap-1"
            accessibilityLiveRegion="polite">
            {rec === 'on' ? (
              <WaveBars heights={[14, 26, 18, 30, 12, 22, 16]} />
            ) : (
              <Text variant="sub" tone="text3">
                {rec === 'ok' ? t.recorded : t.pressAndRead}
              </Text>
            )}
          </View>
        </StepCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          {t.recNote}
        </Text>
      </Screen>
    );

  const toggleAgree = (i: number, on: boolean) =>
    setAgree(on ? agree.filter((x) => x !== i) : [...agree, i]);

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={goBack} />}
        footer={
          <BottomCTA>
            {step === 'intro' && <Cta onPress={() => setStep('consent')}>{t.start}</Cta>}
            {step === 'consent' && (
              <Cta
                disabled={agree.length < t.terms.length || !birthOk || consent.isPending}
                onPress={agreeAndRecord}>
                {t.agreeAndRecord}
              </Cta>
            )}
            {step === 'verify' && (
              <SocialButton provider={provider} onPress={verifyAndRegister}>
                {t.relogin(socialLabel[provider])}
              </SocialButton>
            )}
          </BottomCTA>
        }>
        {step === 'intro' && (
          <>
            <StepCard art="bubble" title={t.introTitle(ME)} sub={t.introSub(ME)} />
            <SectionTitle>{t.howTo}</SectionTitle>
            <ListCard>
              {STEP_ICONS.map((ic, i) => (
                <Row
                  key={ic}
                  divider={i > 0}
                  left={<IconDot name={ic} size={36} />}
                  title={t.steps[ic][0]}
                  sub={t.steps[ic][1]}
                />
              ))}
            </ListCard>
            <Note className="mt-3">{t.introNote(ME)}</Note>
          </>
        )}
        {step === 'verify' && (
          <StepCard art="list" title={t.verifyTitle} sub={t.verifySub(ME, socialLabel[provider])}>
            <Note>{t.verifyNote}</Note>
          </StepCard>
        )}
        {step === 'consent' && (
          <>
            <StepCard art="heart" title={t.consentTitle} sub={t.consentSub} />
            <View className="mt-3 rounded-card bg-card p-5">
              <Field
                label={t.birth}
                value={birth}
                onChangeText={setBirth}
                placeholder={t.birthPlaceholder}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                error={birth.length === 10 && !birthOk ? t.birthError : undefined}
                hint={t.birthHint}
              />
            </View>
            <ListCard className="mt-3">
              {t.terms.map((term, i) => {
                const on = agree.includes(i);
                return (
                  <View
                    key={term}
                    className={cn(
                      'flex-row items-center gap-3.5 py-1 pl-5 pr-4',
                      // ds-ok: 리스트 행 구분선
                      i > 0 && 'border-t border-divider',
                    )}>
                    <Check on={on} onPress={() => toggleAgree(i, on)} label={term} />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => toggleAgree(i, on)}
                      className="flex-1 py-3">
                      <Text>{term}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </ListCard>
          </>
        )}
      </Screen>
      {mic.sheet}
    </>
  );
}
