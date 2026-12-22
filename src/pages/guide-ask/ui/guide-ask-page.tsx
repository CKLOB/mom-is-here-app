import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCreateGuide } from '@/entities/guide';
import { useStore } from '@/entities/demo';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BottomCTA, Cta, Field, Screen, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function GuideAskPage() {
  const t = useT(messages);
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
          else showToast(t.failed);
        },
      },
    );

  return (
    <Screen
      header={<AppBar title={t.title} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta disabled={!question.trim() || create.isPending} onPress={submit}>
            {create.isPending ? t.creating : t.create}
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
            placeholder={t.questionPlaceholder}
            accessibilityLabel={t.question}
            maxLength={200}
            className="min-h-[120px]"
          />
        </View>
        <View className="gap-2 rounded-card bg-card px-5 py-4">
          <Field
            label={t.environment}
            value={environment}
            onChangeText={setEnvironment}
            placeholder={t.environmentPlaceholder}
            maxLength={500}
          />
          <Field
            label={t.experience}
            value={experience}
            onChangeText={setExperience}
            placeholder={t.experiencePlaceholder}
            maxLength={500}
          />
        </View>
        {notFound && (
          <Text variant="sub" tone="text2" className="px-1">
            {t.notFound}
          </Text>
        )}
        <Text variant="meta" tone="text3" className="px-1">
          {t.note}
        </Text>
      </View>
    </Screen>
  );
}
