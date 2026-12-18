import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { AppBar, Icon, ListCard, Screen, SectionTitle, StepCard, Text, Toggle } from '@/shared/ui';

/* ── 음성 데이터 (AI-04 · AI-05) ───────── */

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function VoiceDataPage() {
  const s = useStore();

  return (
    <Screen header={<AppBar title="음성 데이터" onBack={back} />}>
      <StepCard
        art="bubble"
        title="목소리는 글로 바꾼 뒤 바로 지워요"
        sub="목소리 파일과 변환한 글은 서버에 저장하지 않아요. 남는 음성 기록이 없어요."
      />

      <SectionTitle>음성 대화</SectionTitle>
      <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
        <View className="flex-1">
          <Text weight="medium">음성 대화 쓰기</Text>
          <Text variant="sub" tone="text3">
            끄면 음성 질문을 쓰지 않아요
          </Text>
        </View>
        <Toggle
          label="음성 대화 쓰기"
          on={s.consents.voice}
          onChange={() => s.toggleConsent('voice')}
        />
      </View>

      <SectionTitle>엄빠 AI 목소리</SectionTitle>
      <ListCard>
        <View className="px-5 py-4">
          <Text weight="medium">기본 합성 음성</Text>
          <Text variant="sub" tone="text3">
            답변을 읽어 줄 때 쓰는 목소리예요. 항상 합성 음성이라고 표시돼요.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/family/clone')}
          // ds-ok: 리스트 행 구분선
          className="flex-row items-center gap-3 border-t border-divider px-5 py-4 active:bg-inset">
          <View className="flex-1">
            <Text weight="medium">부모님 목소리</Text>
            <Text variant="sub" tone="text3">
              부모님이 본인 확인과 별도 동의로 등록하면 그 목소리를 본뜬 합성 음성으로 들려줘요
            </Text>
          </View>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
      </ListCard>
    </Screen>
  );
}
