import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';

import { terms, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  BottomCTA,
  Check,
  Cta,
  Field,
  Icon,
  Note,
  Screen,
  Sheet,
  StepCard,
  Text,
} from '@/shared/ui';

/* 가입: 번호(또는 이메일) → 인증번호 → 약관 → 온보딩 설문 */
type Step = 'id' | 'code' | 'terms';
const STEPS: Step[] = ['id', 'code', 'terms'];

const fmtPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.length < 4
    ? d
    : d.length < 8
      ? `${d.slice(0, 3)}-${d.slice(3)}`
      : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
};

export function AuthPage() {
  const params = useLocalSearchParams<{ method?: string }>();
  const email = params.method === 'email';
  const set = useStore((s) => s.set);
  const [step, setStep] = useState<Step>('id');
  const [id, setId] = useState('');

  const valid = email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id) : id.replace(/\D/g, '').length === 11;
  const prev = (s: Step): Step => (s === 'terms' ? 'code' : 'id');
  const back = () => {
    if (step !== 'id') setStep(prev(step));
    else if (router.canGoBack()) router.back();
    else router.replace('/onboarding');
  };

  // 안드로이드 뒤로 버튼은 화면을 닫지 않고 이전 단계로
  const first = step === 'id';
  useEffect(() => {
    if (first) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(prev);
      return true;
    });
    return () => sub.remove();
  }, [first]);

  const header = (
    <View className="h-14 flex-row items-center gap-2 px-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="이전"
        onPress={back}
        className="size-11 items-center justify-center active:opacity-60">
        <Icon name="chevronLeft" size={24} />
      </Pressable>
      <View className="mr-5 flex-1 flex-row gap-1">
        {STEPS.map((k, i) => (
          <View
            key={k}
            className={cn(
              'h-1 flex-1 rounded-chip',
              i <= STEPS.indexOf(step) ? 'bg-text-1' : 'bg-hairline',
            )}
          />
        ))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {step === 'id' && (
        <IdStep
          header={header}
          email={email}
          value={id}
          onChange={(v) => setId(email ? v.trim() : fmtPhone(v))}
          valid={valid}
          onNext={() => {
            set({ phone: id });
            setStep('code');
          }}
        />
      )}
      {step === 'code' && (
        <CodeStep
          header={header}
          email={email}
          id={id}
          onEdit={() => setStep('id')}
          onNext={() => setStep('terms')}
        />
      )}
      {step === 'terms' && (
        <TermsStep header={header} onNext={() => router.replace('/onboarding?step=1')} />
      )}
    </KeyboardAvoidingView>
  );
}

type IdStepProps = {
  header: ReactNode;
  email: boolean;
  value: string;
  onChange: (v: string) => void;
  valid: boolean;
  onNext: () => void;
};

function IdStep({ header, email, value, onChange, valid, onNext }: IdStepProps) {
  const touched = value.length > 0;
  const wrong =
    touched &&
    !valid &&
    (email
      ? value.includes('@') && value.length > 5
      : value.replace(/\D/g, '').length >= 3 && !value.startsWith('01'));
  const submit = () => {
    if (valid) onNext();
  };
  return (
    <Screen
      header={header}
      footer={
        <BottomCTA>
          <Cta disabled={!valid} onPress={submit}>
            인증번호 받기
          </Cta>
        </BottomCTA>
      }>
      <StepCard
        art="bubble"
        title={email ? '이메일을 알려주세요' : '휴대폰 번호를 알려주세요'}
        sub={
          email
            ? '인증번호를 메일로 보내드려요'
            : '가입과 로그인에만 쓰고, 다른 사람에게 보이지 않아요'
        }>
        <Field
          label={email ? '이메일' : '휴대폰 번호'}
          autoFocus
          keyboardType={email ? 'email-address' : 'number-pad'}
          autoComplete={email ? 'email' : 'tel'}
          textContentType={email ? 'emailAddress' : 'telephoneNumber'}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          value={value}
          onChangeText={onChange}
          onSubmitEditing={submit}
          placeholder={email ? 'name@example.com' : '010-0000-0000'}
          error={
            wrong
              ? email
                ? '이메일 형식을 확인해 주세요'
                : '010으로 시작하는 번호를 입력해 주세요'
              : undefined
          }
        />
      </StepCard>
    </Screen>
  );
}

const LIMIT = 180;
const LEN = 6;

type CodeStepProps = {
  header: ReactNode;
  email: boolean;
  id: string;
  onEdit: () => void;
  onNext: () => void;
};

function CodeStep({ header, email, id, onEdit, onNext }: CodeStepProps) {
  const showToast = useStore((s) => s.showToast);
  const [code, setCode] = useState('');
  // 남은 시간은 마감 시각에서 계산한다 (앱이 백그라운드에 있던 시간도 빠진다)
  const [deadline, setDeadline] = useState(() => Date.now() + LIMIT * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
      clearTimeout(timer.current);
    };
  }, []);

  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const expired = left === 0;
  // 입력칸이 다시 켜진 다음 프레임에 포커스한다
  const refocus = () => requestAnimationFrame(() => input.current?.focus());

  const verify = (c: string) => {
    setChecking(true);
    timer.current = setTimeout(() => {
      setChecking(false);
      // 데모: 000000은 틀린 번호, 나머지 6자리는 통과
      if (c === '000000') {
        setError('인증번호가 맞지 않아요. 다시 확인해 주세요');
        setCode('');
        refocus();
      } else onNext();
    }, 700);
  };

  const resend = () => {
    const t = Date.now();
    setDeadline(t + LIMIT * 1000);
    setNow(t);
    setCode('');
    setError('');
    showToast('인증번호를 다시 보냈어요');
    refocus();
  };

  return (
    <Screen header={header}>
      <StepCard
        art="envelope"
        title="인증번호를 입력해 주세요"
        sub={
          <>
            {`${id}${email ? '로' : '번으로'} 보냈어요  `}
            <Text
              variant="sub"
              weight="semibold"
              accessibilityRole="button"
              onPress={onEdit}
              className="underline">
              {email ? '이메일' : '번호'} 바꾸기
            </Text>
          </>
        }>
        <Pressable onPress={() => input.current?.focus()} accessible={false}>
          <View className="flex-row gap-2" importantForAccessibility="no-hide-descendants">
            {Array.from({ length: LEN }, (_, i) => {
              const cur = i === code.length && !expired && !checking;
              return (
                <View
                  key={i}
                  className={cn(
                    // ds-ok: 입력 칸 포커스·오류 외곽선 (웹 inset 1.5px), 평소엔 투명으로 자리만 잡는다
                    'h-[52px] flex-1 items-center justify-center rounded-inset border-[1.5px] bg-inset',
                    error ? 'border-danger' : cur ? 'border-text-1' : 'border-transparent',
                  )}>
                  <Text variant="title">{code[i] ?? ''}</Text>
                </View>
              );
            })}
          </View>
          {/* 보이지 않는 실제 입력칸: 숫자 키패드 + 문자 인증번호 자동 채우기 */}
          <TextInput
            ref={input}
            autoFocus
            accessibilityLabel="인증번호 6자리"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
            maxLength={LEN}
            caretHidden
            value={code}
            editable={!expired && !checking}
            onChangeText={(t) => {
              const v = t.replace(/\D/g, '').slice(0, LEN);
              setCode(v);
              setError('');
              if (v.length === LEN) verify(v);
            }}
            className="absolute inset-0 opacity-0"
          />
        </Pressable>

        <View className="mt-3 flex-row items-center justify-between">
          {error ? (
            <Text variant="sub" weight="medium" tone="danger" className="flex-1">
              {error}
            </Text>
          ) : checking ? (
            <Text variant="sub" tone="text2">
              확인하는 중…
            </Text>
          ) : expired ? (
            <Text variant="sub" weight="medium" tone="danger" className="flex-1">
              시간이 지났어요. 다시 받아 주세요
            </Text>
          ) : (
            <Text variant="sub" tone="text3">
              남은 시간{' '}
              <Text variant="sub" weight="semibold">
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
              </Text>
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={resend}
            hitSlop={8}
            className="shrink-0 active:opacity-60">
            <Text variant="sub" weight="semibold" tone="text2">
              다시 받기
            </Text>
          </Pressable>
        </View>

        <Note className="mt-5">
          <Text variant="sub" tone="text2">
            {email
              ? '메일이 안 오면 스팸함을 확인해 주세요.'
              : '문자가 안 오면 번호를 확인하거나 1분 뒤 다시 받아 주세요.'}
            {'\n'}
            <Text variant="meta" tone="text3">
              데모: 아무 숫자 6자리면 통과, 000000은 틀린 번호
            </Text>
          </Text>
        </Note>
      </StepCard>
    </Screen>
  );
}

type Term = (typeof terms)[number];

function TermsStep({ header, onNext }: { header: ReactNode; onNext: () => void }) {
  const [agreed, setAgreed] = useState<string[]>([]);
  // 시트가 닫히는 동안에도 내용이 남도록 마지막 약관을 들고 있는다
  const [open, setOpen] = useState<Term | null>(null);
  const [shown, setShown] = useState(false);
  const all = agreed.length === terms.length;
  const ok = terms.filter((t) => t.required).every((t) => agreed.includes(t.id));
  const toggle = (id: string) =>
    setAgreed(agreed.includes(id) ? agreed.filter((x) => x !== id) : [...agreed, id]);

  return (
    <Screen
      header={header}
      footer={
        <BottomCTA>
          <Cta disabled={!ok} onPress={onNext}>
            동의하고 시작하기
          </Cta>
        </BottomCTA>
      }>
      <StepCard
        art="list"
        title="약관에 동의해 주세요"
        sub="필수 항목에 동의하면 바로 시작할 수 있어요">
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: all }}
          onPress={() => setAgreed(all ? [] : terms.map((t) => t.id))}
          className="w-full flex-row items-center gap-3.5 rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
          <View
            className={cn(
              'size-6 shrink-0 items-center justify-center rounded-chip',
              // ds-ok: 체크 원 외곽선 (Check와 같은 모양)
              all ? 'bg-accent' : 'border-2 border-control',
            )}>
            {all && <Icon name="checkThick" size={16} className="text-on-accent" />}
          </View>
          <Text weight="semibold">모두 동의하기</Text>
        </Pressable>
        <View className="mt-1">
          {terms.map((t, i) => (
            <View
              key={t.id}
              className={cn(
                'flex-row items-center gap-3.5 py-1 pl-4',
                i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
              )}>
              <Check on={agreed.includes(t.id)} onPress={() => toggle(t.id)} label={t.label} />
              <Pressable
                accessibilityRole="button"
                onPress={() => toggle(t.id)}
                className="flex-1 py-2.5 active:opacity-70">
                <Text>
                  <Text variant="sub" weight="medium" tone="text3">
                    {t.required ? '필수' : '선택'}
                  </Text>{' '}
                  {t.label}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.label} 내용 보기`}
                onPress={() => {
                  setOpen(t);
                  setShown(true);
                }}
                className="-mr-2 size-10 items-center justify-center active:opacity-60">
                <Icon name="chevronRight" size={20} className="text-text-off" />
              </Pressable>
            </View>
          ))}
        </View>
      </StepCard>

      <Sheet visible={shown} onClose={() => setShown(false)}>
        {open && (
          <>
            <Text variant="meta" tone="text3">
              {open.required ? '필수' : '선택'}
            </Text>
            <Text variant="head" className="mt-1">
              {open.label}
            </Text>
            <Text tone="text2" className="mt-3">
              {open.body}
            </Text>
            <Cta
              className="mt-6"
              onPress={() => {
                if (!agreed.includes(open.id)) toggle(open.id);
                setShown(false);
              }}>
              동의해요
            </Cta>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
