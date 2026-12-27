import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { usePantrySuggestions, useShoppingActions, useShoppingItems } from '@/entities/shopping';
import { holdWithUndo, useHeldKeys } from '@/features/undo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { isTempId } from '@/shared/lib/temp-id';
import { useTheme } from '@/shared/lib/theme';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import {
  AppBar,
  Check,
  EmptyState,
  ErrorState,
  Icon,
  Illust,
  LinkRow,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Skeleton,
  Text,
  type IllustName,
} from '@/shared/ui';

import { messages } from './messages';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const norm = (n: string) => n.trim().toLowerCase();

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const removeKey = (id: number) => `shopping-remove:${id}`;

const GROUPS = ['RECIPE', 'MANUAL'] as const;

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

export function ShoppingPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const list = useShoppingItems();
  const { add, remove, check, owned } = useShoppingActions();
  const held = useHeldKeys();
  const shopping = (list.data ?? []).filter((i) => !held.includes(removeKey(i.id)));
  const { type, font, colors } = useTheme();
  const [name, setName] = useState('');
  const [skipped, setSkipped] = useState<string[]>([]);
  const suggestions = usePantrySuggestions();
  const pantry = (suggestions.data ?? []).filter((p) => !skipped.includes(norm(p.name)));
  const listed = (n: string) => shopping.find((i) => !i.checked && norm(i.name) === norm(n));
  const inList = (n: string) => {
    const item = listed(n);
    return item && !isTempId(item.id) ? item : undefined;
  };
  const left = shopping.filter((i) => !i.checked).length;
  const onError = () => showToast(t.error);
  const addShop = (n: string) =>
    listed(n) ? showToast(t.already(n)) : add.mutate({ name: n }, { onError });

  const submit = () => {
    if (name.trim()) {
      addShop(name.trim());
      setName('');
    }
  };

  return (
    <>
      <Screen header={<AppBar title={t.title} onBack={goBack} />}>
        {list.isPending ? (
          <View className="pt-4">
            <Skeleton variant="list" />
          </View>
        ) : list.isError ? (
          <View className="pt-4">
            <ErrorState onRetry={() => list.refetch()} />
          </View>
        ) : (
          <>
            {shopping.length === 0 && (
              <EmptyState art="basket" title={t.emptyTitle} sub={t.emptySub} />
            )}
            {shopping.length > 0 && (
              <DetailHead
                art="basket"
                label={t.payOutside}
                title={left ? t.left(left) : t.allBought}
              />
            )}
            <View className="mt-3 flex-row items-center gap-2 rounded-card bg-card p-1.5 pl-4">
              <TextInput
                value={name}
                onChangeText={setName}
                onSubmitEditing={submit}
                submitBehavior="submit"
                returnKeyType="done"
                placeholder={t.addPlaceholder}
                placeholderTextColor={colors.textOff}
                accessibilityLabel={t.addPlaceholder}
                className="h-11 min-w-0 flex-1 py-0 text-text-1"
                style={[
                  { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                  font('medium'),
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.add}
                onPress={submit}
                className="size-11 items-center justify-center rounded-cta bg-fill active:opacity-70">
                <Icon name="plus" size={20} className="text-text-1" />
              </Pressable>
            </View>

            {GROUPS.map((g) => {
              const items = shopping.filter((i) => i.source === g);
              if (!items.length) return null;
              return (
                <View key={g}>
                  <SectionTitle
                    action={
                      <Text variant="sub" tone="text3">
                        {t.count(items.filter((i) => !i.checked).length)}
                      </Text>
                    }>
                    {t.groups[g]}
                  </SectionTitle>
                  <ListCard>
                    {items.map((i, idx) => {
                      const saving = isTempId(i.id);
                      return (
                        <View
                          key={i.id}
                          className={cn(
                            'flex-row items-center gap-3.5 py-3 pl-5 pr-3',
                            idx > 0 && DIVIDER,
                          )}>
                          <Check
                            on={i.checked}
                            disabled={saving}
                            onPress={() =>
                              check.mutate({ id: i.id, checked: !i.checked }, { onError })
                            }
                            label={i.name}
                          />
                          <View
                            className={cn('min-w-0 flex-1', (i.checked || saving) && 'opacity-40')}>
                            <Text weight="medium" className={cn(i.checked && 'line-through')}>
                              {i.name}{' '}
                              <Text weight="normal" tone="text3">
                                {i.quantity}
                              </Text>
                            </Text>
                            {saving ? (
                              <Text variant="meta" tone="text3">
                                {t.saving}
                              </Text>
                            ) : (
                              !!i.sourceName && (
                                <Text variant="meta" tone="text3">
                                  {t.from(i.sourceName)}
                                </Text>
                              )
                            )}
                          </View>
                          {!i.checked && !saving && (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={t.search}
                              onPress={() => openExternalUrl(i.searchUrl).catch(onError)}
                              hitSlop={6}
                              className="size-10 items-center justify-center active:opacity-70">
                              <Icon name="externalLink" size={18} className="text-text-3" />
                            </Pressable>
                          )}
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t.remove}
                            accessibilityState={{ disabled: saving }}
                            disabled={saving}
                            onPress={() =>
                              holdWithUndo(removeKey(i.id), t.removed(i.name), () =>
                                remove.mutateAsync(i.id).catch(onError),
                              )
                            }
                            hitSlop={6}
                            className={cn(
                              'size-10 items-center justify-center active:opacity-70',
                              saving && 'opacity-35',
                            )}>
                            <Icon name="trash" size={18} className="text-text-3" />
                          </Pressable>
                        </View>
                      );
                    })}
                  </ListCard>
                </View>
              );
            })}

            <ListCard className="mt-3">
              <LinkRow title={t.owned} onPress={() => router.push('/pantry')} />
            </ListCard>

            {pantry.length > 0 && (
              <>
                <SectionTitle>{t.pantryTitle}</SectionTitle>
                <ListCard>
                  {pantry.map((p, i) => (
                    <View
                      key={p.name}
                      className={cn('flex-row items-center gap-2 px-5 py-3.5', i > 0 && DIVIDER)}>
                      <View className="min-w-0 flex-1">
                        <Text weight="medium">{p.name}</Text>
                        <Text variant="meta" tone="text3">
                          {p.reason}
                        </Text>
                      </View>
                      {(['have', 'need'] as const).map((v) => (
                        <Pressable
                          key={v}
                          accessibilityRole="button"
                          disabled={owned.isPending || remove.isPending}
                          onPress={() => {
                            if (v === 'need') {
                              if (!listed(p.name)) addShop(p.name);
                              return setSkipped([...skipped, norm(p.name)]);
                            }
                            owned.mutate(
                              { name: p.name },
                              {
                                onSuccess: () => {
                                  const item = inList(p.name);
                                  if (item) remove.mutate(item.id, { onError });
                                },
                                onError,
                              },
                            );
                          }}
                          className="h-8 items-center justify-center rounded-chip border border-hairline px-3" // ds-ok: 선택 칩 외곽선
                        >
                          <Text variant="sub" weight="medium" tone="text2">
                            {v === 'have' ? t.have : t.need}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                </ListCard>
              </>
            )}
            {pantry.length === 0 && suggestions.isSuccess && (
              <>
                <SectionTitle>{t.pantryTitle}</SectionTitle>
                <Note>{t.pantryEmpty}</Note>
                <ListCard className="mt-2">
                  <LinkRow title={t.recommend} onPress={() => router.push('/knowhow/recommend')} />
                </ListCard>
              </>
            )}
          </>
        )}
      </Screen>
    </>
  );
}
