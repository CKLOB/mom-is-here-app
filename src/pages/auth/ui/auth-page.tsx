import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useTerms } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { openWebDoc } from '@/shared/lib/open-web-doc';
import { BottomCTA, Check, Cta, Icon, Screen, Sheet, StepCard, Text } from '@/shared/ui';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/onboarding'));

export function AuthPage() {
  const t = useT(messages);
  const header = (
    <View className="h-14 flex-row items-center px-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.back}
        onPress={back}
        className="size-11 items-center justify-center active:opacity-60">
        <Icon name="chevronLeft" size={24} />
      </Pressable>
    </View>
  );
  return <TermsStep header={header} sub={t.sub} onNext={() => router.push('/onboarding?step=1')} />;
}

type Term = ReturnType<typeof useTerms>[number];

function TermsStep({
  header,
  sub,
  onNext,
}: {
  header: ReactNode;
  sub: string;
  onNext: () => void;
}) {
  const t = useT(messages);
  const terms = useTerms();
  const [agreed, setAgreed] = useState<string[]>([]);
  const [open, setOpen] = useState<Term | null>(null);
  const [shown, setShown] = useState(false);
  const all = agreed.length === terms.length;
  const ok = terms.filter((x) => x.required).every((x) => agreed.includes(x.id));
  const toggle = (id: string) =>
    setAgreed(agreed.includes(id) ? agreed.filter((x) => x !== id) : [...agreed, id]);

  return (
    <Screen
      header={header}
      footer={
        <BottomCTA>
          <Cta disabled={!ok} onPress={onNext}>
            {t.agreeStart}
          </Cta>
        </BottomCTA>
      }>
      <StepCard art="list" title={t.title} sub={sub}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: all }}
          onPress={() => setAgreed(all ? [] : terms.map((x) => x.id))}
          className="w-full flex-row items-center gap-3.5 rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
          <View
            className={cn(
              'size-6 shrink-0 items-center justify-center rounded-chip',
              // ds-ok: 체크 원 외곽선 (Check와 같은 모양)
              all ? 'bg-accent' : 'border-2 border-control',
            )}>
            {all && <Icon name="checkThick" size={16} className="text-on-accent" />}
          </View>
          <Text weight="semibold">{t.agreeAll}</Text>
        </Pressable>
        <View className="mt-2 px-1">
          {terms.map((term, i) => (
            <View
              key={term.id}
              className={cn(
                'flex-row items-center gap-3 px-3',
                i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
              )}>
              <Check
                on={agreed.includes(term.id)}
                onPress={() => toggle(term.id)}
                label={term.label}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => toggle(term.id)}
                className="flex-1 flex-row items-center gap-2 py-4 active:opacity-70">
                <Text className="shrink">{term.label}</Text>
                <Text variant="sub" weight="medium" tone="text3">
                  {term.required ? t.required : t.optional}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.viewLabel(term.label)}
                onPress={() => {
                  setOpen(term);
                  setShown(true);
                }}
                hitSlop={6}
                className="size-9 items-center justify-center active:opacity-60">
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
              {open.required ? t.required : t.optional}
            </Text>
            <Text variant="head" className="mt-1">
              {open.label}
            </Text>
            <Text tone="text2" className="mt-3">
              {open.body}
            </Text>
            {!!open.doc && (
              <Cta tone="fill" className="mt-4" onPress={() => openWebDoc(open.doc!)}>
                {t.readFull}
              </Cta>
            )}
            <Cta
              className="mt-3"
              onPress={() => {
                if (!agreed.includes(open.id)) toggle(open.id);
                setShown(false);
              }}>
              {t.agree}
            </Cta>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
