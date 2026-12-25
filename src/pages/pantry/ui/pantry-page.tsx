import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useOwnedItems, useShoppingActions, type OwnedItem } from '@/entities/shopping';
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
  Sheet,
  Skeleton,
  Text,
} from '@/shared/ui';

import { messages } from './messages';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const norm = (n: string) => n.trim().toLowerCase();

const toDate = (v: string) => {
  const d = v.replace(/[^0-9]/g, '').slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join('-');
};

const isDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

function ExpiryForm({ item, onClose }: { item: OwnedItem; onClose: () => void }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { ownedExpiry } = useShoppingActions();
  const [date, setDate] = useState(item.expiresOn ?? '');
  const save = (expiresOn: string | null) =>
    ownedExpiry.mutate(
      { id: item.id, expiresOn },
      { onSuccess: onClose, onError: () => showToast(t.error) },
    );
  return (
    <>
      <Text variant="head">{item.name}</Text>
      <View className="mt-4">
        <Field
          label={t.expiryLabel}
          value={date}
          onChangeText={(v) => setDate(toDate(v))}
          placeholder={t.expiryPlaceholder}
          keyboardType="number-pad"
          maxLength={10}
          error={date && !isDate(date) ? t.expiryError : undefined}
        />
      </View>
      <Text variant="meta" tone="text3" className="mt-3">
        {t.expiryNote}
      </Text>
      <Cta
        className="mt-5"
        disabled={!isDate(date) || ownedExpiry.isPending}
        onPress={() => save(date)}>
        {t.save}
      </Cta>
      {!!item.expiresOn && (
        <Cta
          tone="fill"
          className="mt-2"
          disabled={ownedExpiry.isPending}
          onPress={() => save(null)}>
          {t.clearExpiry}
        </Cta>
      )}
    </>
  );
}

const back = () => (router.canGoBack() ? router.back() : router.replace('/shopping'));

export function PantryPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const list = useOwnedItems();
  const { owned, removeOwned } = useShoppingActions();
  const [name, setName] = useState('');
  const [expires, setExpires] = useState('');
  const [editing, setEditing] = useState<OwnedItem | null>(null);
  const items = list.data ?? [];
  const onError = () => showToast(t.error);

  const submit = () => {
    const n = name.trim();
    if (!n || owned.isPending || (expires && !isDate(expires))) return;
    if (items.some((i) => norm(i.name) === norm(n))) return showToast(t.already(n));
    owned.mutate(
      { name: n, expiresOn: expires || null },
      {
        onSuccess: () => {
          setName('');
          setExpires('');
        },
        onError,
      },
    );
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
      <View className="mt-3">
        <Field
          label={t.expiryLabel}
          value={expires}
          onChangeText={(v) => setExpires(toDate(v))}
          placeholder={t.expiryPlaceholder}
          keyboardType="number-pad"
          maxLength={10}
          error={expires && !isDate(expires) ? t.expiryError : undefined}
        />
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
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint={t.editExpiry}
                  onPress={() => setEditing(i)}
                  className="min-w-0 flex-1 py-1 active:opacity-70">
                  <Text weight="medium">{i.name}</Text>
                  <Text variant="meta" tone="text3">
                    {i.expiresOn ? t.expiresOn(i.expiresOn) : t.noExpiry}
                  </Text>
                </Pressable>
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
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        {editing && <ExpiryForm key={editing.id} item={editing} onClose={() => setEditing(null)} />}
      </Sheet>
    </Screen>
  );
}
