import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  amountLabel,
  useRecommendRecipes,
  useScanFridge,
  type RecipeRecommendation,
} from '@/entities/recipe-recommend';
import { useOwnedItems, useShoppingActions } from '@/entities/shopping';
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
  LinkRow,
  ListCard,
  MiniBtn,
  Note,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

const MAX_BYTES = 10 * 1024 * 1024;

const norm = (n: string) => n.trim().toLowerCase();

const merge = (list: string[], more: string[]) =>
  more.reduce(
    (acc, n) => (n.trim() && !acc.some((x) => norm(x) === norm(n)) ? [...acc, n.trim()] : acc),
    list,
  );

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
              {
                recipeName: r.title,
                ingredients: r.missingIngredients.map((m) => ({
                  name: m.name,
                  quantity: amountLabel({ ...m, name: '' }),
                })),
              },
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
  const showToast = useStore((s) => s.showToast);
  const recommend = useRecommendRecipes();
  const scan = useScanFridge();
  const owned = useOwnedItems();
  const [input, setInput] = useState('');
  const [picked, setItems] = useState<string[] | null>(null);
  const [cameraOff, setCameraOff] = useState(false);
  const [found, setFound] = useState<number | null>(null);
  const items =
    picked ??
    merge(
      [],
      (owned.data ?? []).map((o) => o.name),
    );

  const add = () => {
    setItems(merge(items, [input]));
    setInput('');
  };

  const scanPhoto = (asset: ImagePicker.ImagePickerAsset) => {
    if (asset.fileSize && asset.fileSize > MAX_BYTES) return showToast(t.tooBig);
    setFound(null);
    scan.mutate(
      { uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType },
      {
        onSuccess: (res) => {
          setItems((prev) => merge(prev ?? items, res.ingredients));
          setFound(res.ingredients.length);
        },
        onError: () => showToast(t.scanFailed),
      },
    );
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    setCameraOff(!perm.granted);
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled) scanPhoto(res.assets[0]);
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled) scanPhoto(res.assets[0]);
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
        <View className="gap-3 rounded-card bg-card px-5 py-5">
          <Text weight="medium">{t.photoTitle}</Text>
          <Text variant="sub" tone="text2">
            {t.photoNote}
          </Text>
          {scan.isPending ? (
            <Text variant="sub" tone="text3">
              {t.scanning}
            </Text>
          ) : (
            <View className="flex-row gap-2">
              <MiniBtn icon="camera" onPress={takePhoto}>
                {t.takePhoto}
              </MiniBtn>
              <MiniBtn icon="image" onPress={pickPhoto}>
                {t.pickPhoto}
              </MiniBtn>
            </View>
          )}
          {cameraOff && (
            <Note>
              <View className="gap-2">
                <Text variant="sub" tone="text2">
                  {t.cameraOff}
                </Text>
                <View className="flex-row">
                  <MiniBtn onPress={() => Linking.openSettings().catch(() => showToast(t.failed))}>
                    {t.openSettings}
                  </MiniBtn>
                </View>
              </View>
            </Note>
          )}
        </View>
        {found !== null && <Note>{found ? t.found(found) : t.notFound}</Note>}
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
        <ListCard>
          <LinkRow title={t.owned} onPress={() => router.push('/pantry')} />
        </ListCard>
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
