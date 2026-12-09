import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { user, useStore } from '@/entities/demo';
import {
  AppBar,
  BottomCTA,
  Cta,
  Field,
  MiniBtn,
  Screen,
  Text,
  TextArea,
  Toggle,
} from '@/shared/ui';

const ME = '아빠';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 부모가 가족 레시피를 직접 등록 (KNW-03). 부모가 쓴 것 = 제공자 승인, 공개 범위는 부모가 고름 */
export function ParentRecipePage() {
  const addFamilyRecipe = useStore((s) => s.addFamilyRecipe);
  const showToast = useStore((s) => s.showToast);
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState('20');
  const [ings, setIngs] = useState([{ name: '', qty: '' }]);
  const [steps, setSteps] = useState('');
  const [memo, setMemo] = useState('');
  const [useAi, setUseAi] = useState(true);
  const valid = title.trim() && ings.some((i) => i.name.trim()) && steps.trim();

  const save = () => {
    addFamilyRecipe({
      id: 'fr' + Date.now(),
      title: title.trim(),
      by: ME,
      minutes: Number(minutes) || 20,
      serves: '1~2인분',
      ingredients: ings
        .filter((i) => i.name.trim())
        .map((i) => ({ name: i.name.trim(), qty: i.qty.trim(), have: false })),
      steps: steps
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      memo: memo.trim() || undefined,
      source: { type: 'family', label: `${ME}가 직접 쓴 레시피` },
    });
    showToast(
      useAi
        ? `${user.name}이 레시피에 올렸어요. 엄빠 AI도 참고해요`
        : `${user.name}이 레시피에 올렸어요`,
    );
    router.replace('/parent');
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<AppBar title="레시피 남기기" onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta disabled={!valid} onPress={save}>
              {`${user.name}이에게 레시피 보내기`}
            </Cta>
          </BottomCTA>
        }
        contentClassName="gap-3">
        <View className="rounded-card bg-card p-5">
          <View className="flex-row gap-2">
            <View className="min-w-0 flex-1">
              <Field
                label="요리 이름"
                value={title}
                onChangeText={setTitle}
                placeholder="예: 아빠 된장찌개"
              />
            </View>
            <View className="w-24">
              <Field
                label="시간 (분)"
                inputMode="numeric"
                value={minutes}
                onChangeText={(v) => setMinutes(v.replace(/\D/g, ''))}
              />
            </View>
          </View>
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            재료
          </Text>
          <View className="mt-2 gap-2">
            {ings.map((g, i) => (
              <View key={i} className="flex-row gap-2">
                <View className="min-w-0 flex-1">
                  <Field
                    accessibilityLabel={`재료 ${i + 1}`}
                    value={g.name}
                    onChangeText={(v) =>
                      setIngs(ings.map((x, j) => (j === i ? { ...x, name: v } : x)))
                    }
                    placeholder="두부"
                  />
                </View>
                <View className="w-28 shrink-0">
                  <Field
                    accessibilityLabel={`재료 ${i + 1} 양`}
                    value={g.qty}
                    onChangeText={(v) =>
                      setIngs(ings.map((x, j) => (j === i ? { ...x, qty: v } : x)))
                    }
                    placeholder="반 모"
                  />
                </View>
              </View>
            ))}
          </View>
          <View className="mt-3 flex-row">
            <MiniBtn icon="plus" onPress={() => setIngs([...ings, { name: '', qty: '' }])}>
              재료 추가
            </MiniBtn>
          </View>
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3" className="mb-2">
            만드는 법 · 한 줄에 한 단계
          </Text>
          <TextArea
            value={steps}
            onChangeText={setSteps}
            placeholder={'멸치 육수를 먼저 내\n된장 풀고 감자 넣어 10분'}
          />
          <Text variant="meta" tone="text3" className="mb-2 mt-4">
            {user.name}이에게 한마디 (선택)
          </Text>
          <TextArea value={memo} onChangeText={setMemo} placeholder="불은 약하게. 급하면 다 탄다" />
        </View>
        <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="flex-1">
            <Text weight="medium">엄빠 AI가 참고하기</Text>
            <Text variant="sub" tone="text3">
              끄면 레시피 목록에만 보여요. 언제든 바꿀 수 있어요
            </Text>
          </View>
          <Toggle label="엄빠 AI가 참고하기" on={useAi} onChange={() => setUseAi(!useAi)} />
        </View>
        <Text variant="meta" tone="text3" className="px-1">
          {user.name}이에게만 보여요. 다른 사람에게 공개되지 않아요.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
