import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useFamilyRecipeActions } from '@/entities/family-recipe';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BottomCTA, Cta, Field, MiniBtn, Screen, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Props = {
  title: string;
  cta: string;
  memoLabel: string;
  footnote: string;
  successToast: string;
  onSaved: () => void;
};

export function FamilyRecipeForm({
  title: barTitle,
  cta,
  memoLabel,
  footnote,
  successToast,
  onSaved,
}: Props) {
  const t = useT(messages);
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
        body:
          [memo.trim(), minutes ? t.cookTime(minutes) : ''].filter(Boolean).join('\n') ||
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
        onError: () => showToast(t.failed),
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
                label={t.dish}
                value={title}
                onChangeText={setTitle}
                placeholder={t.dishPlaceholder}
              />
            </View>
            <View className="w-24">
              <Field
                label={t.minutes}
                inputMode="numeric"
                value={minutes}
                onChangeText={(v) => setMinutes(v.replace(/\D/g, ''))}
              />
            </View>
          </View>
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {t.ingredients}
          </Text>
          <View className="mt-2 gap-2">
            {ings.map((g, i) => (
              <View key={i} className="flex-row gap-2">
                <View className="min-w-0 flex-1">
                  <Field
                    accessibilityLabel={t.ingredient(i + 1)}
                    value={g.name}
                    onChangeText={(v) =>
                      setIngs(ings.map((x, j) => (j === i ? { ...x, name: v } : x)))
                    }
                    placeholder={t.ingredientPlaceholder}
                  />
                </View>
                <View className="w-28 shrink-0">
                  <Field
                    accessibilityLabel={t.ingredientQty(i + 1)}
                    value={g.qty}
                    onChangeText={(v) =>
                      setIngs(ings.map((x, j) => (j === i ? { ...x, qty: v } : x)))
                    }
                    placeholder={t.qtyPlaceholder}
                  />
                </View>
              </View>
            ))}
          </View>
          <View className="mt-3 flex-row">
            <MiniBtn icon="plus" onPress={() => setIngs([...ings, { name: '', qty: '' }])}>
              {t.addIngredient}
            </MiniBtn>
          </View>
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3" className="mb-2">
            {t.steps}
          </Text>
          <TextArea value={steps} onChangeText={setSteps} placeholder={t.stepsPlaceholder} />
          <Text variant="meta" tone="text3" className="mb-2 mt-4">
            {memoLabel}
          </Text>
          <TextArea value={memo} onChangeText={setMemo} placeholder={t.memoPlaceholder} />
        </View>
        <Text variant="meta" tone="text3" className="px-1">
          {footnote}
        </Text>
      </Screen>
    </>
  );
}
