import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useInviteActions } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  BottomCTA,
  Check,
  Cta,
  EmptyState,
  Icon,
  type IconName,
  Illust,
  ListCard,
  Logo,
  Screen,
  SectionTitle,
  StepCard,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

export function FriendInvitePage() {
  const t = useT(messages);
  const { code, type } = useLocalSearchParams<{ code?: string; type?: string }>();
  const rel = t.rel[type === 'sibling' ? 'sibling' : 'friend'];
  const perks: [IconName, string, string][] = [
    ['image', t.perks.image[0], t.perks.image[1](rel)],
    ['send', t.perks.send[0], t.perks.send[1]],
  ];
  const onboarded = useStore((s) => s.onboarded);
  const showToast = useStore((s) => s.showToast);
  const { accept, reject } = useInviteActions();
  const [ok, setOk] = useState(false);
  const [state, setState] = useState<'open' | 'done' | 'declined'>('open');
  const fail = (e: unknown) => showToast(e instanceof Error ? e.message : t.failed);
  const decide = (kind: 'done' | 'declined') => {
    if (!code) return setState(kind);
    const m = kind === 'done' ? accept : reject;
    m.mutate(code, { onSuccess: () => setState(kind), onError: fail });
  };

  if (state === 'declined')
    return (
      <Screen scroll={false} contentClassName="pt-16">
        <View className="px-1">
          <EmptyState
            art="envelope"
            title={t.declinedTitle}
            sub={code ? t.declinedCode : t.declinedDemo(rel)}>
            {code ? (
              <Cta tone="fill" onPress={() => router.replace(onboarded ? '/' : '/onboarding')}>
                {t.goHome}
              </Cta>
            ) : (
              <Cta tone="fill" onPress={() => setState('open')}>
                {t.lookAgain}
              </Cta>
            )}
          </EmptyState>
        </View>
      </Screen>
    );

  if (state === 'done')
    return (
      <Screen
        contentClassName="pt-14"
        footer={
          <BottomCTA>
            <View className="gap-2">
              <Cta onPress={() => router.replace(onboarded ? '/' : '/onboarding')}>
                {t.startApp}
              </Cta>
              <Cta tone="fill" onPress={() => router.replace('/my')}>
                {t.demoBack}
              </Cta>
            </View>
          </BottomCTA>
        }>
        <StepCard art="heart" title={t.connectedTitle(rel)} sub={t.connectedSub(rel)} />
      </Screen>
    );

  return (
    <Screen
      header={
        <View className="h-14 flex-row items-center px-5">
          <Logo />
        </View>
      }
      footer={
        <BottomCTA>
          <View className="gap-2">
            <Cta disabled={!ok || accept.isPending} onPress={() => decide('done')}>
              {t.accept}
            </Cta>
            <Cta tone="fill" disabled={reject.isPending} onPress={() => decide('declined')}>
              {t.decline}
            </Cta>
          </View>
        </BottomCTA>
      }>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="heart" size={104} glow />
        </View>
        <Text variant="meta" tone="text3" className="mt-2">
          {t.invitedMeta(rel)}
        </Text>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {t.invitedTitle(rel)}
        </Text>
        <Text tone="text2" className="mt-2">
          {t.intro(rel)}
        </Text>
      </View>

      <SectionTitle>{t.whenConnected}</SectionTitle>
      <ListCard>
        {perks.map(([ic, title, d], i) => (
          <View
            key={ic}
            className={cn(
              'flex-row items-start gap-3.5 px-5 py-4',
              // ds-ok: 리스트 행 구분선
              i > 0 && 'border-t border-divider',
            )}>
            <View className="mt-0.5">
              <Icon name={ic} size={22} className="text-text-1" />
            </View>
            <View className="min-w-0 flex-1">
              <Text weight="medium">{title}</Text>
              <Text variant="sub" tone="text2" className="mt-0.5">
                {d}
              </Text>
            </View>
          </View>
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.hidden(rel)}
      </Text>

      <View className="mt-6 rounded-card bg-card py-1">
        <View className="flex-row items-center gap-3.5 py-1 pl-5 pr-4">
          <Check on={ok} onPress={() => setOk(!ok)} label={t.agreeLabel} />
          <Pressable
            accessibilityRole="button"
            onPress={() => setOk(!ok)}
            className="flex-1 py-2.5">
            <Text>
              <Text variant="sub" weight="medium" tone="text3">
                {t.required}{' '}
              </Text>
              {t.agreeText}
            </Text>
          </Pressable>
        </View>
      </View>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.signupNote}
      </Text>
    </Screen>
  );
}
