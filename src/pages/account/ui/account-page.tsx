import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useMyProfile } from '@/entities/member';
import { AppBar, BrandMark, ListCard, Screen, SOCIAL_LABEL, Text } from '@/shared/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/my'));

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View className={`flex-row items-center gap-3 px-5 py-4`}>
      <Text weight="medium" className="w-16">
        {label}
      </Text>
      <Text
        tone="text2"
        className="min-w-0 flex-1 text-right"
        numberOfLines={1}
        ellipsizeMode="middle">
        {value}
      </Text>
    </View>
  );
}

/** 로그인한 계정의 공급자·이름·이메일 */
export function AccountPage() {
  const provider = useStore((s) => s.loginProvider) ?? 'kakao';
  const profile = useMyProfile().data;
  return (
    <Screen header={<AppBar title="로그인 계정" onBack={goBack} />} contentClassName="pt-2">
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <Text weight="medium" className="flex-1">
            로그인 방식
          </Text>
          <BrandMark provider={provider} size={16} className="text-text-3" />
          <Text tone="text2">{`${SOCIAL_LABEL[provider]}로 로그인`}</Text>
        </View>
        <Line label="이름" value={profile?.nickname || '제공되지 않았어요'} />
        {/* 카카오는 이메일을 안 줄 수 있고, Apple은 가려진 주소를 줄 수 있다 */}
        <Line label="이메일" value={profile?.email || '제공되지 않았어요'} />
      </ListCard>
    </Screen>
  );
}
