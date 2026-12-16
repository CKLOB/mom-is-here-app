import { useShoppingActions } from '@/entities/shopping';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { recipes, SourceTag, useStore } from '@/entities/demo';
import { useFamilyRecipeList } from '@/features/knowledge';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  BottomCTA,
  Cta,
  Illust,
  ListCard,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
  type IllustName,
} from '@/shared/ui';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 상세 화면 머리: 가운데 일러스트 → 라벨 → 제목 */
function DetailHead({
  art,
  label,
  title,
  children,
}: {
  art: IllustName;
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <View className="rounded-card bg-card px-5 pb-6 pt-4">
      <View className="items-center">
        <Illust name={art} size={104} glow />
      </View>
      <Text variant="meta" tone="text3" className="mt-2">
        {label}
      </Text>
      <Text variant="title" accessibilityRole="header" className="mt-1">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function RecipeDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fromRecipe } = useShoppingActions();
  const showToast = useStore((s) => s.showToast);
  const { recipes: familyRecipes, isPending } = useFamilyRecipeList();
  const r = [...familyRecipes, ...recipes].find((x) => x.id === id);
  if (!r && isPending)
    return (
      <Screen header={<AppBar title="레시피" onBack={goBack} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (!r) return <Redirect href="/knowhow?tab=recipe" />;
  const need = r.ingredients.filter((i) => !i.have);
  return (
    <Screen
      header={<AppBar title="레시피" onBack={goBack} />}
      contentClassName="pb-6"
      footer={
        <BottomCTA>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Cta
                tone="fill"
                onPress={() => {
                  fromRecipe.mutate(
                    { recipeName: r.title, ingredients: need.map((n) => n.name) },
                    {
                      onSuccess: () => showToast(`재료 ${need.length}개를 담았어요`),
                      onError: () => showToast('잠깐 문제가 생겼어요. 다시 시도해 주세요'),
                    },
                  );
                }}>
                재료 담기
              </Cta>
            </View>
            <View className="flex-1">
              <Cta onPress={() => router.push('/family/post')}>다 만들었어요</Cta>
            </View>
          </View>
        </BottomCTA>
      }>
      <DetailHead
        art="pot"
        label={r.minutes ? `${r.minutes}분 · ${r.serves}` : r.source.label}
        title={r.title}>
        <View className="mt-3">
          <SourceTag source={r.source} />
        </View>
        {!!r.memo && (
          <View className="mt-4 rounded-inset bg-inset px-4 py-3.5">
            <Text variant="meta" tone="text3">
              From. {r.by}
            </Text>
            <Text className="mt-1">{r.memo}</Text>
          </View>
        )}
      </DetailHead>

      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            집에 있는 것 {r.ingredients.length - need.length}/{r.ingredients.length}
          </Text>
        }>
        재료
      </SectionTitle>
      <ListCard>
        {r.ingredients.map((i, idx) => (
          <View
            key={i.name}
            className={cn('flex-row items-center gap-3 px-5 py-3.5', idx > 0 && DIVIDER)}>
            <Text className="flex-1">{i.name}</Text>
            <Text variant="sub" tone="text3">
              {i.qty}
            </Text>
            <Text
              variant="meta"
              weight="medium"
              tone={i.have ? 'textOff' : 'accent'}
              className="w-12 text-right">
              {i.have ? '있음' : '사야 함'}
            </Text>
          </View>
        ))}
      </ListCard>

      <SectionTitle>만드는 법</SectionTitle>
      <ListCard>
        {r.steps.map((s, i) => (
          <View key={i} className={cn('flex-row gap-3.5 px-5 py-4', i > 0 && DIVIDER)}>
            <View className="size-6 shrink-0 items-center justify-center rounded-chip bg-fill">
              <Text variant="meta" weight="semibold">
                {i + 1}
              </Text>
            </View>
            <Text className="min-w-0 flex-1">{s}</Text>
          </View>
        ))}
      </ListCard>
    </Screen>
  );
}
