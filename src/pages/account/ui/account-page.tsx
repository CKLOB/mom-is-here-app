import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useMyProfile } from '@/entities/member';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BrandMark, ListCard, Screen, Text, useSocialLabel } from '@/shared/ui';

import { messages } from './messages';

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

export function AccountPage() {
  const provider = useStore((s) => s.loginProvider) ?? 'kakao';
  const profile = useMyProfile().data;
  const t = useT(messages);
  const socialLabel = useSocialLabel();
  return (
    <Screen header={<AppBar title={t.title} onBack={goBack} />} contentClassName="pt-2">
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <Text weight="medium" className="flex-1">
            {t.method}
          </Text>
          <BrandMark provider={provider} size={16} className="text-text-3" />
          <Text tone="text2">{t.loggedInWith(socialLabel[provider])}</Text>
        </View>
        <Line label={t.name} value={profile?.nickname || t.notProvided} />
        <Line label={t.email} value={profile?.email || t.notProvided} />
      </ListCard>
    </Screen>
  );
}
