import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCreateGuide } from '@/entities/guide';
import { useStore } from '@/entities/demo';
import { ApiError } from '@/shared/api';
import { AppBar, BottomCTA, Cta, Field, Screen, Text, TextArea } from '@/shared/ui';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 궁금한 생활 질문을 적으면 서버가 생활 지식에서 준비물·단계·확인 항목을 만들어 준다 */
export function GuideAskPage() {
  const showToast = useStore((s) => s.showToast);
  const addMyGuide = useStore((s) => s.addMyGuide);
  const create = useCreateGuide();
  const [question, setQuestion] = useState('');
  const [environment, setEnvironment] = useState('');
  const [experience, setExperience] = useState('');
  const [notFound, setNotFound] = useState(false);

  const submit = () =>
    create.mutate(
      {
        question: question.trim(),
        environment: environment.trim() || undefined,
        experience: experience.trim() || undefined,
      },
      {
        onSuccess: (g) => {
          addMyGuide(g.id);
          router.replace({ pathname: '/knowhow/my-guide/[id]', params: { id: String(g.id) } });
        },
        onError: (e) => {
          if (e instanceof ApiError && e.status === 404) setNotFound(true);
          else showToast('가이드를 만들지 못했어요. 다시 시도해 주세요');
        },
      },
    );

  return (
    <Screen
      header={<AppBar title="맞춤 가이드 받기" onBack={back} />}
      footer={
        <BottomCTA>
          <Cta disabled={!question.trim() || create.isPending} onPress={submit}>
            {create.isPending ? '만드는 중…' : '가이드 만들기'}
          </Cta>
        </BottomCTA>
      }>
      <View className="gap-3">
        <View className="rounded-card bg-card p-2">
          <TextArea
            value={question}
            onChangeText={(v) => {
              setQuestion(v);
              setNotFound(false);
            }}
            placeholder="예: 패딩 세탁은 어떻게 해요?"
            accessibilityLabel="궁금한 것"
            maxLength={200}
            className="min-h-[120px]"
          />
        </View>
        <View className="gap-2 rounded-card bg-card px-5 py-4">
          <Field
            label="내 환경 (선택)"
            value={environment}
            onChangeText={setEnvironment}
            placeholder="예: 원룸, 드럼 세탁기"
            maxLength={500}
          />
          <Field
            label="해 본 경험 (선택)"
            value={experience}
            onChangeText={setExperience}
            placeholder="예: 처음 해 봐요, 지난번에 얼룩이 남았어요"
            maxLength={500}
          />
        </View>
        {notFound && (
          <Text variant="sub" tone="text2" className="px-1">
            관련 생활 지식이 아직 없어요. 질문을 조금 다르게 적어 보거나, 엄빠에게 물어보세요.
          </Text>
        )}
        <Text variant="meta" tone="text3" className="px-1">
          내 환경과 경험을 적으면 더 맞는 안내를 만들어요. 안내는 생활 지식 문서를 바탕으로 해요.
        </Text>
      </View>
    </Screen>
  );
}
