import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useAppStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { AppBar, Icon, ListCard, Screen, SectionTitle, StepCard, Text, Toggle } from '@/shared/ui';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function VoiceDataPage() {
  const s = useAppStore();
  const t = useT(messages);

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />}>
      <StepCard art="bubble" title={t.heroTitle} sub={t.heroSub} />

      <SectionTitle>{t.voiceChat}</SectionTitle>
      <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
        <View className="flex-1">
          <Text weight="medium">{t.useVoice}</Text>
          <Text variant="sub" tone="text3">
            {t.useVoiceSub}
          </Text>
        </View>
        <Toggle
          label={t.useVoice}
          on={s.consents.voice}
          onChange={() => s.toggleConsent('voice')}
        />
      </View>

      <SectionTitle>{t.aiVoice}</SectionTitle>
      <ListCard>
        <View className="px-5 py-4">
          <Text weight="medium">{t.defaultVoice}</Text>
          <Text variant="sub" tone="text3">
            {t.defaultVoiceSub}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/family/clone')}
          // ds-ok: 리스트 행 구분선
          className="flex-row items-center gap-3 border-t border-divider px-5 py-4 active:bg-inset">
          <View className="flex-1">
            <Text weight="medium">{t.parentVoice}</Text>
            <Text variant="sub" tone="text3">
              {t.parentVoiceSub}
            </Text>
          </View>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
      </ListCard>
    </Screen>
  );
}
