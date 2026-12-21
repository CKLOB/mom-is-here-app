import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { AppBar, BottomCTA, Cta, Field, MiniBtn, Screen, Text, TextArea } from '@/shared/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Props = {
  title: string;
  cta: string;
  /** 마지막 입력칸 이름 (선택) */
  memoLabel: string;
  footnote: string;
  successToast: string;
  onSaved: () => void;
};

/** 가족 레시피 등록 폼 (KNW-03). 부모 화면과 자녀 노하우 탭이 함께 쓴다 */
export function FamilyRecipeForm({
  title: barTitle,
  cta,
  memoLabel,
  footnote,
  successToast,
  onSaved,
}: Props) {
  const { create } = useFamilyRecipeActions();
  const showToast = useStore((s) => s.showToast);
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState('20');
  const [ings, setIngs] = useState([{ name: '', qty: '' }]);
  const [steps, setSteps] = useState('');
  const [memo, setMemo] = useState('');
  const valid = title.trim() && ings.some((i) => i.name.trim()) && steps.trim();

  const save = () =>
    create.mutate(
      {
        kind: 'RECIPE',
        title: title.trim(),
        // 서버 필드는 제목·본문·재료·순서뿐이라 조리 시간과 한마디는 본문에 적는다
        body:
          [memo.trim(), minutes ? `조리 시간 ${minutes}분` : ''].filter(Boolean).join('\n') ||
          title.trim(),
        ingredients: ings
          .filter((i) => i.name.trim())
          .map((i) => ({ name: i.name.trim(), quantity: i.qty.trim() || undefined })),
        steps: steps
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
      },
      {
        onSuccess: () => {
          showToast(successToast);
          onSaved();
        },
        onError: () => showToast('레시피를 보내지 못했어요. 다시 시도해 주세요'),
      },
    );

  return (
    <>
      <Screen
        header={<AppBar title={barTitle} onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta disabled={!valid || create.isPending} onPress={save}>
              {cta}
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
            {memoLabel}
          </Text>
          <TextArea value={memo} onChangeText={setMemo} placeholder="불은 약하게. 급하면 다 탄다" />
        </View>
        <Text variant="meta" tone="text3" className="px-1">
          {footnote}
        </Text>
      </Screen>
    </>
  );
}
