import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { terms, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { openWebDoc } from '@/shared/lib/open-web-doc';
import {
  BottomCTA,
  Check,
  Cta,
  Icon,
  Screen,
  Sheet,
  SOCIAL_LABEL,
  StepCard,
  Text,
} from '@/shared/ui';

/* 가입: 소셜 로그인(온보딩 첫 화면) → 처음이면 약관 동의 → 온보딩 설문. 이미 가입한 계정은 바로 홈으로 */
const back = () => (router.canGoBack() ? router.back() : router.replace('/onboarding'));

export function AuthPage() {
  const provider = useStore((s) => s.loginProvider);
  const header = (
    <View className="h-14 flex-row items-center px-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="이전"
        onPress={back}
        className="size-11 items-center justify-center active:opacity-60">
        <Icon name="chevronLeft" size={24} />
      </Pressable>
    </View>
  );
  return (
    <TermsStep
      header={header}
      sub={
        provider
          ? `${SOCIAL_LABEL[provider]} 계정으로 가입해요. 필수 항목에 동의하면 바로 시작할 수 있어요`
          : '필수 항목에 동의하면 바로 시작할 수 있어요'
      }
      onNext={() => router.replace('/onboarding?step=1')}
    />
  );
}

type Term = (typeof terms)[number];

function TermsStep({
  header,
  sub,
  onNext,
}: {
  header: ReactNode;
  sub: string;
  onNext: () => void;
}) {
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
      <StepCard art="list" title="약관에 동의해 주세요" sub={sub}>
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
                hitSlop={6}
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
            {'doc' in open && (
              <Cta tone="fill" className="mt-4" onPress={() => openWebDoc(open.doc)}>
                전문 보기
              </Cta>
            )}
            <Cta
              className="mt-3"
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
