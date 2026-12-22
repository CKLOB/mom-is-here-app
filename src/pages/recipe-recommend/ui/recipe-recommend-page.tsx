import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  amountLabel,
  useRecommendRecipes,
  type RecipeRecommendation,
} from '@/entities/recipe-recommend';
import { useShoppingActions } from '@/entities/shopping';
import { ApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  BottomCTA,
  Cta,
  EmptyState,
  Field,
  Icon,
  Note,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
} from '@/shared/ui';

const back = () => (router.canGoBack() ? router.back() : router.replace('/knowhow?tab=recipe'));

function Result({ r }: { r: RecipeRecommendation }) {
  const showToast = useStore((s) => s.showToast);
  const { fromRecipe } = useShoppingActions();
  const family = r.source === 'FAMILY';
  return (
    <View className="gap-3 rounded-card bg-card px-5 py-5">
      <View>
        <Text variant="meta" tone={family ? 'accent' : 'text3'}>
          {family ? '가족 레시피' : 'AI가 제안한 일반 요리'}
        </Text>
        <Text variant="head" className="mt-0.5">
          {r.title}
        </Text>
      </View>
      <View>
        <Text variant="meta" tone="text3">
          재료
        </Text>
        <Text variant="sub" className="mt-0.5">
          {r.ingredients.map(amountLabel).join(', ')}
        </Text>
      </View>
      {r.missingIngredients.length > 0 && (
        <View>
          <Text variant="meta" tone="accent">
            부족한 재료
          </Text>
          <Text variant="sub" className="mt-0.5">
            {r.missingIngredients.map(amountLabel).join(', ')}
          </Text>
        </View>
      )}
      <View className="gap-1.5">
        <Text variant="meta" tone="text3">
          만드는 법
        </Text>
        {r.steps.map((s, i) => (
          <Text key={i} variant="sub">
            {i + 1}. {s}
          </Text>
        ))}
      </View>
      {r.missingIngredients.length > 0 && (
        <Cta
          tone="fill"
          disabled={fromRecipe.isPending}
          onPress={() =>
            fromRecipe.mutate(
              { recipeName: r.title, ingredients: r.missingIngredients.map((m) => m.name) },
              {
                onSuccess: (added) =>
                  showToast(
                    added.length
                      ? `재료 ${added.length}개를 담았어요`
                      : '필요한 재료가 이미 장보기에 있어요',
                  ),
                onError: () => showToast('잠깐 문제가 생겼어요. 다시 시도해 주세요'),
              },
            )
          }>
          부족한 재료 장보기에 담기
        </Cta>
      )}
    </View>
  );
}

export function RecipeRecommendPage() {
  const recommend = useRecommendRecipes();
  const [input, setInput] = useState('');
  const [items, setItems] = useState<string[]>([]);

  const add = () => {
    const v = input.trim();
    if (v && !items.includes(v)) setItems([...items, v]);
    setInput('');
  };
  const error =
    recommend.error instanceof ApiError && recommend.error.status === 503
      ? 'AI 서비스를 지금은 쓸 수 없어요. 잠시 뒤에 다시 해 주세요.'
      : recommend.isError
        ? '추천을 받지 못했어요. 다시 시도해 주세요.'
        : null;

  return (
    <Screen
      header={<AppBar title="재료로 요리 추천" onBack={back} />}
      footer={
        <BottomCTA>
          <Cta
            disabled={items.length === 0 || recommend.isPending}
            onPress={() => recommend.mutate(items)}>
            {recommend.isPending ? '찾는 중…' : '요리 추천받기'}
          </Cta>
        </BottomCTA>
      }>
      <View className="gap-3">
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Field
              label="집에 있는 재료"
              value={input}
              onChangeText={setInput}
              onSubmitEditing={add}
              returnKeyType="done"
              placeholder="예: 계란, 두부, 대파"
              maxLength={50}
            />
          </View>
          <View className="w-20">
            <Cta tone="fill" disabled={!input.trim()} onPress={add}>
              추가
            </Cta>
          </View>
        </View>
        {items.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {items.map((it) => (
              <Pressable
                key={it}
                accessibilityRole="button"
                accessibilityLabel={`${it} 빼기`}
                onPress={() => setItems(items.filter((x) => x !== it))}
                className="h-9 flex-row items-center gap-1 rounded-chip bg-fill px-3.5 active:opacity-60">
                <Text variant="sub" weight="medium">
                  {it}
                </Text>
                <Icon name="close" size={14} className="text-text-3" />
              </Pressable>
            ))}
          </View>
        )}
        {error && <Note>{error}</Note>}
      </View>

      {recommend.isPending && (
        <View className="mt-3">
          <Skeleton variant="list" />
        </View>
      )}
      {recommend.data &&
        (recommend.data.length === 0 ? (
          <EmptyState
            art="pot"
            title="만들 만한 요리를 못 찾았어요"
            sub="재료를 더 적어 보면 찾을 수 있어요"
          />
        ) : (
          <>
            <SectionTitle>추천 요리</SectionTitle>
            <View className={cn('gap-3')}>
              {recommend.data.map((r, i) => (
                <Result key={`${r.source}-${r.title}-${i}`} r={r} />
              ))}
            </View>
          </>
        ))}
    </Screen>
  );
}
