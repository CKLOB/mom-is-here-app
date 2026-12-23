import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useOwnedItems, useShoppingActions } from '@/entities/shopping';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  ListCard,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const norm = (n: string) => n.trim().toLowerCase();

const back = () => (router.canGoBack() ? router.back() : router.replace('/shopping'));

export function PantryPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const list = useOwnedItems();
  const { owned, removeOwned } = useShoppingActions();
  const [name, setName] = useState('');
  const items = list.data ?? [];
  const onError = () => showToast(t.error);

  const submit = () => {
    const n = name.trim();
    if (!n || owned.isPending) return;
    if (items.some((i) => norm(i.name) === norm(n))) return showToast(t.already(n));
    owned.mutate(n, { onSuccess: () => setName(''), onError });
  };

  return (
    <Screen
      header={<AppBar title={t.title} onBack={back} />}
      footer={
        <BottomCTA>
          <Cta disabled={items.length === 0} onPress={() => router.push('/knowhow/recommend')}>
            {t.recommend}
          </Cta>
        </BottomCTA>
      }>
      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <Field
            label={t.addLabel}
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
            returnKeyType="done"
            placeholder={t.placeholder}
            maxLength={100}
          />
        </View>
        <View className="w-20">
          <Cta tone="fill" disabled={!name.trim() || owned.isPending} onPress={submit}>
            {t.add}
          </Cta>
        </View>
      </View>

      {list.isPending ? (
        <View className="mt-3">
          <Skeleton variant="list" />
        </View>
      ) : list.isError ? (
        <View className="mt-3">
          <ErrorState onRetry={() => list.refetch()} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState art="basket" title={t.emptyTitle} sub={t.emptySub} className="mt-3" />
      ) : (
        <>
          <SectionTitle
            action={
              <Text variant="sub" tone="text3">
                {t.count(items.length)}
              </Text>
            }>
            {t.listTitle}
          </SectionTitle>
          <ListCard>
            {items.map((i, idx) => (
              <View
                key={i.id}
                className={cn('flex-row items-center gap-3 py-3 pl-5 pr-3', idx > 0 && DIVIDER)}>
                <Text weight="medium" className="min-w-0 flex-1">
                  {i.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.usedUp(i.name)}
                  disabled={removeOwned.isPending}
                  onPress={() => removeOwned.mutate(i.id, { onError })}
                  hitSlop={6}
                  className="size-10 items-center justify-center active:opacity-70">
                  <Icon name="trash" size={18} className="text-text-3" />
                </Pressable>
              </View>
            ))}
          </ListCard>
        </>
      )}
    </Screen>
  );
}
