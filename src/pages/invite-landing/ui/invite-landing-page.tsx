import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { InviteGone, inviteHref, isInviteGone, useInviteActions } from '@/entities/connection';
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
  Text,
} from '@/shared/ui';

import { messages } from './messages';

export function InviteLandingPage() {
  const t = useT(messages);
  const { who, code } = useLocalSearchParams<{ who: string; code?: string }>();
  const showToast = useStore((s) => s.showToast);
  const set = useStore((s) => s.set);
  const onboarded = useStore((s) => s.onboarded);
  const { accept, reject } = useInviteActions();
  const [ok, setOk] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [gone, setGone] = useState(false);
  const fail = (e: unknown) =>
    isInviteGone(e) ? setGone(true) : showToast(e instanceof Error ? e.message : t.failed);
  // 수락·거절은 로그인해야 할 수 있다. 링크를 기억해 두고 로그인을 마치면 이 화면으로 돌아온다
  const loginFirst = (c: string) => {
    set({ pendingInvite: inviteHref({ code: c, type: 'parent' }) });
    showToast(t.loginFirst);
    router.replace('/onboarding');
  };
  const onAccept = () => {
    if (!code) return router.replace('/parent');
    if (!onboarded) return loginFirst(code);
    accept.mutate(code, { onSuccess: () => router.replace('/parent'), onError: fail });
  };
  const onDecline = () => {
    if (!code) return setDeclined(true);
    if (!onboarded) return loginFirst(code);
    reject.mutate(code, { onSuccess: () => setDeclined(true), onError: fail });
  };
  const nameKey = code ? 'parent' : who === 'mom' ? 'mom' : 'dad';
  const name = t.names[nameKey];
  const goHome = () => router.replace(onboarded ? '/' : '/onboarding');

  if (gone) return <InviteGone onHome={goHome} />;

  if (declined)
    return (
      <Screen scroll={false} contentClassName="pt-16">
        <View className="px-1">
          <EmptyState
            art="envelope"
            title={t.declinedTitle}
            sub={code ? t.declinedCode : t.declinedDemo}>
            {code ? (
              <Cta tone="fill" onPress={goHome}>
                {t.goHome}
              </Cta>
            ) : (
              <Cta tone="fill" onPress={() => setDeclined(false)}>
                {t.lookAgain}
              </Cta>
            )}
          </EmptyState>
        </View>
      </Screen>
    );

  const perks: [IconName, string, string][] = [
    ['send', t.perks.send[0], t.perks.send[1]],
    ['image', t.perks.image[0], t.perks.image[1](name)],
    ['sparkle', t.perks.sparkle[0], t.perks.sparkle[1](name)],
  ];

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
            <Cta disabled={!ok || accept.isPending} onPress={onAccept}>
              {t.accept}
            </Cta>
            <Cta tone="fill" disabled={reject.isPending} onPress={onDecline}>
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
          {t.invitedMeta}
        </Text>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {t.invitedTitle[nameKey]}
        </Text>
        <Text tone="text2" className="mt-2">
          {t.intro(name)}
        </Text>
      </View>

      <SectionTitle>{t.canDo}</SectionTitle>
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
        {t.hidden}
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
    </Screen>
  );
}
