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
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/knowhow?tab=recipe'));

function Result({ r }: { r: RecipeRecommendation }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { fromRecipe } = useShoppingActions();
  const family = r.source === 'FAMILY';
  return (
    <View className="gap-3 rounded-card bg-card px-5 py-5">
      <View>
        <Text variant="meta" tone={family ? 'accent' : 'text3'}>
          {family ? t.family : t.ai}
        </Text>
        <Text variant="head" className="mt-0.5">
          {r.title}
        </Text>
      </View>
      <View>
        <Text variant="meta" tone="text3">
          {t.ingredients}
        </Text>
        <Text variant="sub" className="mt-0.5">
          {r.ingredients.map(amountLabel).join(', ')}
        </Text>
      </View>
      {r.missingIngredients.length > 0 && (
        <View>
          <Text variant="meta" tone="accent">
            {t.missing}
          </Text>
          <Text variant="sub" className="mt-0.5">
            {r.missingIngredients.map(amountLabel).join(', ')}
          </Text>
        </View>
      )}
      <View className="gap-1.5">
        <Text variant="meta" tone="text3">
          {t.steps}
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
                onSuccess: (added) => {
                  showToast(added.length ? t.added(added.length) : t.alreadyInCart);
                  router.push('/shopping');
                },
                onError: () => showToast(t.failed),
              },
            )
          }>
          {t.addMissing}
        </Cta>
      )}
    </View>
  );
}

export function RecipeRecommendPage() {
  const t = useT(messages);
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
      ? t.unavailable
      : recommend.isError
        ? t.error
        : null;

  return (
    <Screen
      header={<AppBar title={t.title} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta
            disabled={items.length === 0 || recommend.isPending}
            onPress={() => recommend.mutate(items)}>
            {recommend.isPending ? t.searching : t.recommend}
          </Cta>
        </BottomCTA>
      }>
      <View className="gap-3">
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Field
              label={t.atHome}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={add}
              returnKeyType="done"
              placeholder={t.placeholder}
              maxLength={50}
            />
          </View>
          <View className="w-20">
            <Cta tone="fill" disabled={!input.trim()} onPress={add}>
              {t.add}
            </Cta>
          </View>
        </View>
        {items.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {items.map((it) => (
              <Pressable
                key={it}
                accessibilityRole="button"
                accessibilityLabel={t.remove(it)}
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
          <EmptyState art="pot" title={t.emptyTitle} sub={t.emptySub} />
        ) : (
          <>
            <SectionTitle>{t.results}</SectionTitle>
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
