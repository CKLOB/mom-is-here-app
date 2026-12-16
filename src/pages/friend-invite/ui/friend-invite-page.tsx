import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useInviteActions } from '@/entities/connection';
import { user, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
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

const PERKS: [IconName, string, string][] = [
  ['image', '소식 보기', `${user.name}님이 나를 골라 공유한 글만 보여요`],
  ['send', '내 소식 공유 (선택)', '내가 고른 사람에게만, 원할 때만 올려요'],
];

/* ── 형제자매 · 친구가 초대 링크를 열었을 때 (CON-01 수락 · 거절) ── */
export function FriendInvitePage() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const onboarded = useStore((s) => s.onboarded);
  const showToast = useStore((s) => s.showToast);
  const { accept, reject } = useInviteActions();
  const [ok, setOk] = useState(false);
  const [state, setState] = useState<'open' | 'done' | 'declined'>('open');
  // 초대 코드가 있으면 서버에 수락·거절을 보낸다. 없으면 미리보기(데모)
  const fail = (e: unknown) => showToast(e instanceof Error ? e.message : '처리하지 못했어요');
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
            title="초대를 거절했어요"
            sub={
              code
                ? '다시 연결하려면 초대한 사람에게 새 링크를 요청해 주세요.'
                : `${user.name}님에게는 '아직 수락하지 않음'으로만 보여요. 링크는 7일 동안 다시 열 수 있어요.`
            }>
            {!code && (
              <Cta tone="fill" onPress={() => setState('open')}>
                다시 볼게요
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
              {/* 온보딩을 마친 상태면 온보딩 화면이 닫혀 있어 홈으로 보낸다 */}
              <Cta onPress={() => router.replace(onboarded ? '/' : '/onboarding')}>
                나도 엄마왔다 시작하기
              </Cta>
              <Cta tone="fill" onPress={() => router.replace('/my')}>
                데모: 원래 화면으로
              </Cta>
            </View>
          </BottomCTA>
        }>
        <StepCard
          art="heart"
          title={`${user.name}님과 연결됐어요`}
          sub={`${user.name}님이 나에게 공유한 소식이 오면 알려드려요. 내 소식은 내가 고른 사람에게만 보여요.`}
        />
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
              수락하고 연결하기
            </Cta>
            <Cta tone="fill" disabled={reject.isPending} onPress={() => decide('declined')}>
              거절할게요
            </Cta>
          </View>
        </BottomCTA>
      }>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="heart" size={104} glow />
        </View>
        <Text variant="meta" tone="text3" className="mt-2">
          {user.name}님이 보낸 초대 · 7일 뒤 만료
        </Text>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {`${user.name}님이 친구로\n초대했어요`}
        </Text>
        <Text tone="text2" className="mt-2">
          혼자 사는 {user.name}님의 일상 소식을 받아보고, 나도 원하면 소식을 나눠요.
        </Text>
      </View>

      <SectionTitle>연결하면</SectionTitle>
      <ListCard>
        {PERKS.map(([ic, t, d], i) => (
          <View
            key={t}
            className={cn(
              'flex-row items-start gap-3.5 px-5 py-4',
              // ds-ok: 리스트 행 구분선
              i > 0 && 'border-t border-divider',
            )}>
            <View className="mt-0.5">
              <Icon name={ic} size={22} className="text-text-1" />
            </View>
            <View className="min-w-0 flex-1">
              <Text weight="medium">{t}</Text>
              <Text variant="sub" tone="text2" className="mt-0.5">
                {d}
              </Text>
            </View>
          </View>
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        보이지 않는 것 · {user.name}님의 할 일, 일정, 위치, AI와 나눈 대화, 가족 노하우
      </Text>

      <View className="mt-6 rounded-card bg-card py-1">
        <View className="flex-row items-center gap-3.5 py-1 pl-5 pr-4">
          <Check on={ok} onPress={() => setOk(!ok)} label="초대 수락 및 이용 범위 동의" />
          <Pressable
            accessibilityRole="button"
            onPress={() => setOk(!ok)}
            className="flex-1 py-2.5">
            <Text>
              <Text variant="sub" weight="medium" tone="text3">
                필수{' '}
              </Text>
              초대 수락 · 이용 범위 동의
            </Text>
          </Pressable>
        </View>
      </View>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        엄마왔다 계정이 없으면 카카오·Google·Apple 계정으로 바로 만들어요. 연결은 언제든 끊을 수
        있어요.
      </Text>
    </Screen>
  );
}
