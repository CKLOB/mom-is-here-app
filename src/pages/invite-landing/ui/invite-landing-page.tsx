import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { user } from '@/entities/demo';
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
  Text,
  Toggle,
} from '@/shared/ui';

/** 초대 링크를 연 부모님이 처음 보는 화면 */
export function InviteLandingPage() {
  const { who } = useLocalSearchParams<{ who: string }>();
  const name = who === 'mom' ? '엄마' : '아빠';
  const [ok, setOk] = useState(false);
  const [interview, setInterview] = useState(true);
  const [declined, setDeclined] = useState(false);

  if (declined)
    return (
      <Screen scroll={false} contentClassName="pt-16">
        <View className="px-1">
          <EmptyState
            art="envelope"
            title="초대를 거절했어요"
            sub={`${user.name}님에게는 '아직 수락하지 않음'으로만 보여요. 링크는 7일 동안 다시 열 수 있어요.`}>
            <Cta tone="fill" onPress={() => setDeclined(false)}>
              다시 볼게요
            </Cta>
          </EmptyState>
        </View>
      </Screen>
    );

  const perks: [IconName, string, string][] = [
    ['send', '질문에 답장하기', `${user.name}이가 보낸 생활 질문에 글이나 말로 답해요`],
    ['image', '소식 보기', `${user.name}이가 ${name}에게 공유한 글만 보여요`],
    ['sparkle', 'AI 인터뷰 (선택)', `${name}의 노하우와 말투를 남겨요. 승인한 것만 쓰여요`],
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
            <Cta disabled={!ok} onPress={() => router.replace('/parent')}>
              수락하고 시작하기
            </Cta>
            <Cta tone="fill" onPress={() => setDeclined(true)}>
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
          {`${user.name}이가 ${name}를\n초대했어요`}
        </Text>
        <Text tone="text2" className="mt-2">
          혼자 사는 {user.name}이가 모르는 걸 {name}에게 직접 물어보고, 답장은 가족 노하우로 남겨요.
        </Text>
      </View>

      <SectionTitle>수락하면 할 수 있어요</SectionTitle>
      <ListCard>
        {perks.map(([ic, t, d], i) => (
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
        보이지 않는 것 · {user.name}이의 할 일, 일정, 위치, AI와 나눈 대화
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
        <View
          // ds-ok: 리스트 행 구분선
          className="flex-row items-center gap-3.5 border-t border-divider py-3 pl-5 pr-4">
          <Text className="flex-1">
            <Text variant="sub" weight="medium" tone="text3">
              선택{' '}
            </Text>
            AI 인터뷰 참여
          </Text>
          <Toggle label="AI 인터뷰 참여" on={interview} onChange={() => setInterview(!interview)} />
        </View>
      </View>
    </Screen>
  );
}
