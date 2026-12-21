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
import { withGa } from '@/shared/lib/josa';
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
  SOCIAL_LABEL,
  SocialButton,
  StepCard,
  Text,
} from '@/shared/ui';

import { WaveBars } from './wave-bars';

/* ── 부모 음성 클로닝 (AI-05): 안내 → 별도 동의 → 녹음 → 본인 확인 → 등록 → 완료 ── */
/** 문장 하나를 이보다 짧게 녹음하면 다시 읽게 한다 */
const MIN_LINE_SECONDS = 1;

const READ_LINES = [
  '오늘 오후에 비 온대. 나갈 때 우산 챙겨.',
  '분리수거는 화요일이랑 금요일이야. 전날 밤에 내놔.',
  '보일러는 끄지 말고 외출 모드로 해 두고 나가.',
  '밥은 거르지 말고, 모르는 거 있으면 전화해.',
  '자전거 체인은 체인 오일만 바르고 겉은 닦아내.',
];
const VOICE_TERMS = [
  `만 19세 이상이고, 내 목소리를 직접 녹음해요`,
  `자녀 앱의 생활 안내에만 써요`,
  `들릴 때마다 '합성 음성'이라고 표시돼요`,
  `다른 사람 앱, 전화, 광고에는 쓰지 않아요`,
  `언제든 철회할 수 있고, 철회하면 바로 지워요`,
];
const STEPS: [IconName, string, string][] = [
  ['write', '따로 동의', '앱 이용 동의와 별개로 목소리 동의를 받아요'],
  ['microphone', '문장 5개 녹음', '1~2분쯤 걸려요. 녹음은 만든 뒤 지워요'],
  ['lock', '본인 확인', '가입한 계정으로 한 번 더 로그인해요'],
];

const BIRTH = /^(\d{4})-(\d{2})-(\d{2})$/;
/** 실제 있는 지난 날짜인지 */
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
  const ME = useMyParentName();
  const showToast = useStore((s) => s.showToast);
  const mic = usePermission('mic');
  const [step, setStep] = useState<'intro' | 'consent' | 'record' | 'verify' | 'making' | 'done'>(
    'intro',
  );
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

  /** 동의를 서버에 남긴 뒤 녹음으로 간다 */
  const agreeAndRecord = () =>
    consent.mutate(
      { type: 'VOICE_CLONE', agreed: true },
      {
        onSuccess: () =>
          // "계속하기"를 누르면 휴대폰 마이크 권한 창을 바로 띄우고, 허용했을 때만 녹음 단계로 간다
          mic.request(async () => {
            if (await requestMicPermission()) return setStep('record');
            useStore.getState().setPerm('mic', 'denied');
            showToast('마이크를 허용하지 않아 목소리를 녹음할 수 없어요');
          }, goHome),
        onError: () => showToast('동의를 저장하지 못했어요. 다시 시도해 주세요'),
      },
    );

  const toggleRec = async () => {
    if (rec === 'on') {
      // 너무 짧게 끊었으면 이 문장은 다시 녹음하게 한다
      if (recorder.stop(line) < MIN_LINE_SECONDS) {
        showToast('너무 짧아요. 문장을 끝까지 읽어 주세요');
        return setRec('idle');
      }
      return setRec('ok');
    }
    try {
      await recorder.start();
      setRec('on');
    } catch (e) {
      showToast(e instanceof MicDenied ? e.message : '녹음을 시작하지 못했어요');
    }
  };

  const nextLine = async () => {
    setRec('idle');
    if (line + 1 < READ_LINES.length) return setLine(line + 1);
    try {
      setSampleUri(await recorder.build());
      setStep('verify');
    } catch {
      showToast('녹음 파일을 만들지 못했어요. 다시 녹음해 주세요');
    }
  };

  /** 방금 다시 로그인해 받은 토큰으로 바로 등록한다 (토큰은 5분 안에만 쓸 수 있다) */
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
          onError: (e) => setFailure(e.message || '목소리를 만들지 못했어요'),
        },
      );
    } catch (e) {
      if (e instanceof LoginCancelled) return;
      showToast(e instanceof Error ? e.message : '본인 확인하지 못했어요');
    }
  };

  /** 처음부터 다시 녹음한다 */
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
              <Cta onPress={goHome}>홈으로</Cta>
            ) : failure ? (
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Cta tone="fill" onPress={restart}>
                    다시 녹음
                  </Cta>
                </View>
                <View className="flex-1">
                  <Cta onPress={() => setStep('verify')}>다시 시도</Cta>
                </View>
              </View>
            ) : undefined}
          </BottomCTA>
        }>
        <View accessibilityLiveRegion="polite">
          <StepCard
            art="bubble"
            title={
              step === 'done'
                ? '목소리가 준비됐어요'
                : failure
                  ? '목소리를 만들지 못했어요'
                  : '목소리를 만들고 있어요'
            }
            sub={
              step === 'done'
                ? `이제 자녀의 생활 안내를 ${ME} 목소리로 읽어줘요. 원본 녹음은 지웠어요.`
                : (failure ?? '보통 1~2분 걸려요. 이 화면에서 잠시 기다려 주세요.')
            }>
            {step === 'making' && !failure && <Progress value={0.6} />}
          </StepCard>
          {step === 'done' && (
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              마음이 바뀌면 홈 › 내 정보 · 동의에서 철회할 수 있어요.
            </Text>
          )}
        </View>
      </Screen>
    );

  if (step === 'record')
    return (
      <Screen
        header={
          <View className="h-14 flex-row items-center gap-2 px-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="그만하기"
              onPress={() => {
                recorder.reset();
                goHome();
              }}
              className="size-11 items-center justify-center">
              <Icon name="close" size={24} />
            </Pressable>
            <View className="flex-1 flex-row items-center gap-3 pr-5">
              <Progress value={line / READ_LINES.length} className="flex-1" />
              <Text variant="sub" weight="semibold" tone="text2">
                {line + 1}/{READ_LINES.length}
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
                    다시
                  </Cta>
                </View>
                <View className="flex-1">
                  <Cta onPress={nextLine}>
                    {line + 1 < READ_LINES.length ? '다음 문장' : '녹음 끝내기'}
                  </Cta>
                </View>
              </View>
            ) : (
              <Cta icon={rec === 'on' ? 'squareFill' : 'microphone'} onPress={toggleRec}>
                {rec === 'on' ? '다 읽었어요' : '녹음하기'}
              </Cta>
            )}
          </BottomCTA>
        }>
        <StepCard
          art="bubble"
          title="이 문장을 평소처럼 읽어 주세요"
          sub="조용한 곳에서, 휴대폰을 입에서 한 뼘 떨어뜨려 주세요">
          <Note>
            <Text weight="medium">{READ_LINES[line]}</Text>
          </Note>
          <View
            className="mt-4 h-8 flex-row items-center justify-center gap-1"
            accessibilityLiveRegion="polite">
            {rec === 'on' ? (
              <WaveBars heights={[14, 26, 18, 30, 12, 22, 16]} />
            ) : (
              <Text variant="sub" tone="text3">
                {rec === 'ok' ? '잘 녹음됐어요' : '버튼을 누르고 읽어 주세요'}
              </Text>
            )}
          </View>
        </StepCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          녹음은 목소리를 만드는 데만 쓰고, 만든 뒤 바로 지워요.
        </Text>
      </Screen>
    );

  const toggleAgree = (i: number, on: boolean) =>
    setAgree(on ? agree.filter((x) => x !== i) : [...agree, i]);

  return (
    <>
      <Screen
        header={<AppBar title="내 목소리로 읽어주기" onBack={goBack} />}
        footer={
          <BottomCTA>
            {step === 'intro' && <Cta onPress={() => setStep('consent')}>시작하기</Cta>}
            {step === 'consent' && (
              <Cta
                disabled={agree.length < VOICE_TERMS.length || !birthOk || consent.isPending}
                onPress={agreeAndRecord}>
                동의하고 녹음하기
              </Cta>
            )}
            {step === 'verify' && (
              <SocialButton provider={provider} onPress={verifyAndRegister}>
                {`${SOCIAL_LABEL[provider]}로 다시 로그인`}
              </SocialButton>
            )}
          </BottomCTA>
        }>
        {step === 'intro' && (
          <>
            <StepCard
              art="bubble"
              title={`${ME} 목소리로\n자녀에게 안내해요`}
              sub={`우산 챙기기, 분리수거 같은 생활 안내를 ${ME} 목소리로 들려줘요. 선택이에요.`}
            />
            <SectionTitle>이렇게 해요</SectionTitle>
            <ListCard>
              {STEPS.map(([ic, t, d], i) => (
                <Row
                  key={t}
                  divider={i > 0}
                  left={<IconDot name={ic} size={36} />}
                  title={t}
                  sub={d}
                />
              ))}
            </ListCard>
            <Note className="mt-3">
              {`자녀는 ${withGa(ME)} 직접 녹음하고 동의해야만 이 목소리를 쓸 수 있어요. 다른 사람이 대신 등록할 수 없어요.`}
            </Note>
          </>
        )}
        {step === 'verify' && (
          <StepCard
            art="list"
            title="본인 확인"
            sub={`${withGa(ME)} 가입한 ${SOCIAL_LABEL[provider]} 계정으로 한 번 더 로그인해 주세요`}>
            <Note>
              다른 사람이 대신 목소리를 등록하지 못하게, 등록할 때마다 확인해요. 다른 계정으로
              로그인하면 등록할 수 없어요.
            </Note>
          </StepCard>
        )}
        {step === 'consent' && (
          <>
            <StepCard
              art="heart"
              title="목소리 사용 동의"
              sub="앱 이용 동의와 따로 받는 동의예요. 모두 확인해야 녹음할 수 있어요."
            />
            <View className="mt-3 rounded-card bg-card p-5">
              <Field
                label="생년월일"
                value={birth}
                onChangeText={setBirth}
                placeholder="예: 1970-05-15"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                error={birth.length === 10 && !birthOk ? '날짜를 확인해 주세요' : undefined}
                hint="만 19세 이상인지 확인하는 데만 쓰고, 저장하지 않아요"
              />
            </View>
            <ListCard className="mt-3">
              {VOICE_TERMS.map((t, i) => {
                const on = agree.includes(i);
                return (
                  <View
                    key={t}
                    className={cn(
                      'flex-row items-center gap-3.5 py-1 pl-5 pr-4',
                      // ds-ok: 리스트 행 구분선
                      i > 0 && 'border-t border-divider',
                    )}>
                    <Check on={on} onPress={() => toggleAgree(i, on)} label={t} />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => toggleAgree(i, on)}
                      className="flex-1 py-3">
                      <Text>{t}</Text>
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
