import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { user, useStore } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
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
  MiniBtn,
  Note,
  Progress,
  Row,
  Screen,
  SectionTitle,
  StepCard,
  Text,
} from '@/shared/ui';

import { WaveBars } from './wave-bars';

const ME = '아빠';

/* ── 부모 음성 클로닝 (AI-05): 안내 → 본인 확인 → 별도 동의 → 녹음 → 완료 ── */
const READ_LINES = [
  '오늘 오후에 비 온대. 나갈 때 우산 챙겨.',
  '분리수거는 화요일이랑 금요일이야. 전날 밤에 내놔.',
  '보일러는 끄지 말고 외출 모드로 해 두고 나가.',
  '밥은 거르지 말고, 모르는 거 있으면 전화해.',
  '자전거 체인은 체인 오일만 바르고 겉은 닦아내.',
];
const VOICE_TERMS = [
  `만 19세 이상이고, 내 목소리를 직접 녹음해요`,
  `${user.name}이 앱의 생활 안내와 AI 통화에만 써요`,
  `들릴 때마다 '합성 음성'이라고 표시돼요`,
  `다른 사람 앱, 전화, 광고에는 쓰지 않아요`,
  `언제든 철회할 수 있고, 철회하면 바로 지워요`,
];
const STEPS: [IconName, string, string][] = [
  ['lock', '본인 확인', '휴대폰 번호로 직접 하는지 확인해요'],
  ['write', '따로 동의', '앱 이용 동의와 별개로 목소리 동의를 받아요'],
  ['microphone', '문장 5개 녹음', '3분쯤 걸려요. 녹음은 만든 뒤 지워요'],
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
const goHome = () => router.replace('/parent');

export function ParentVoicePage() {
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const mic = usePermission('mic');
  const [step, setStep] = useState<'intro' | 'verify' | 'consent' | 'record' | 'making' | 'done'>(
    'intro',
  );
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [agree, setAgree] = useState<number[]>([]);
  const [line, setLine] = useState(0);
  const [rec, setRec] = useState<'idle' | 'on' | 'ok'>('idle');

  if (step === 'making' || step === 'done')
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            {step === 'making' ? (
              <Cta
                onPress={() => {
                  set({ parentVoice: 'active' });
                  setStep('done');
                }}>
                다 됐는지 확인 (데모)
              </Cta>
            ) : (
              <Cta onPress={goHome}>홈으로</Cta>
            )}
          </BottomCTA>
        }>
        <View accessibilityLiveRegion="polite">
          <StepCard
            art="bubble"
            title={step === 'making' ? '목소리를 만들고 있어요' : '목소리가 준비됐어요'}
            sub={
              step === 'making'
                ? '보통 1~2분 걸려요. 화면을 닫아도 계속 만들어요.'
                : `이제 ${user.name}이의 생활 안내를 ${ME} 목소리로 읽어줘요. 원본 녹음은 지웠어요.`
            }>
            {step === 'making' ? (
              <Progress value={0.6} />
            ) : (
              <View className="flex-row">
                <MiniBtn
                  icon="megaphone"
                  onPress={() => showToast(`“${READ_LINES[0]}” · 합성 음성으로 들려줘요`)}>
                  들어보기 · 합성 음성
                </MiniBtn>
              </View>
            )}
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
              onPress={goHome}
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
                  <Cta
                    onPress={() => {
                      setRec('idle');
                      if (line + 1 < READ_LINES.length) setLine(line + 1);
                      else setStep('making');
                    }}>
                    {line + 1 < READ_LINES.length ? '다음 문장' : '녹음 끝내기'}
                  </Cta>
                </View>
              </View>
            ) : (
              <Cta
                icon={rec === 'on' ? 'squareFill' : 'microphone'}
                onPress={() => setRec(rec === 'on' ? 'ok' : 'on')}>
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
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<AppBar title="내 목소리로 읽어주기" onBack={goBack} />}
        footer={
          <BottomCTA>
            {step === 'intro' && <Cta onPress={() => setStep('verify')}>시작하기</Cta>}
            {step === 'verify' &&
              (sent ? (
                <Cta disabled={code.length < 6} onPress={() => setStep('consent')}>
                  확인
                </Cta>
              ) : (
                <Cta
                  onPress={() => {
                    setSent(true);
                    showToast('인증번호를 보냈어요');
                  }}>
                  인증번호 받기
                </Cta>
              ))}
            {step === 'consent' && (
              <Cta
                disabled={agree.length < VOICE_TERMS.length}
                onPress={() => mic.request(() => setStep('record'), goHome)}>
                동의하고 녹음하기
              </Cta>
            )}
          </BottomCTA>
        }>
        {step === 'intro' && (
          <>
            <StepCard
              art="bubble"
              title={`${ME} 목소리로\n${user.name}이에게 안내해요`}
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
              {`${user.name}이는 ${ME}가 직접 녹음하고 동의해야만 이 목소리를 쓸 수 있어요. 다른 사람이 대신 등록할 수 없어요.`}
            </Note>
          </>
        )}
        {step === 'verify' && (
          <StepCard art="list" title="본인 확인" sub={`${ME} 명의 휴대폰으로 확인해요`}>
            <View className="gap-3">
              <Field label="휴대폰 번호" value="010-2345-6789" editable={false} />
              {sent && (
                <Field
                  label="인증번호 6자리"
                  inputMode="numeric"
                  autoFocus
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                  hint="문자로 보냈어요 · 3:00 안에 입력"
                />
              )}
            </View>
          </StepCard>
        )}
        {step === 'consent' && (
          <>
            <StepCard
              art="heart"
              title="목소리 사용 동의"
              sub="앱 이용 동의와 따로 받는 동의예요. 모두 확인해야 녹음할 수 있어요."
            />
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
    </KeyboardAvoidingView>
  );
}
