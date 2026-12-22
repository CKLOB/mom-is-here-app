import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { usePantrySuggestions, useShoppingActions, useShoppingItems } from '@/entities/shopping';
import { cn } from '@/shared/lib/cn';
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

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const norm = (n: string) => n.trim().toLowerCase();

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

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
  const showToast = useStore((s) => s.showToast);
  const list = useShoppingItems();
  const { add, remove, check, owned } = useShoppingActions();
  const shopping = list.data ?? [];
  const { type, font, colors } = useTheme();
  const [name, setName] = useState('');
  const [skipped, setSkipped] = useState<string[]>([]);
  const suggestions = usePantrySuggestions();
  const pantry = (suggestions.data ?? []).filter((p) => !skipped.includes(norm(p.name)));
  const inList = (n: string) =>
    shopping.find((i) => !i.checked && !isTempId(i.id) && norm(i.name) === norm(n));
  const left = shopping.filter((i) => !i.checked).length;
  const onError = () => showToast('잠깐 문제가 생겼어요. 다시 시도해 주세요');
  const addShop = (n: string) => add.mutate({ name: n }, { onError });

  const submit = () => {
    if (name.trim()) {
      addShop(name.trim());
      setName('');
    }
  };

  return (
    <>
      <Screen header={<AppBar title="장보기" onBack={goBack} />}>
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
              <EmptyState
                art="basket"
                title="살 게 없어요"
                sub={'레시피에서 재료를 담거나\n직접 추가하면 여기에 모여요'}
              />
            )}
            {shopping.length > 0 && (
              <DetailHead
                art="basket"
                label="결제는 앱 밖에서 해요"
                title={left ? `${left}개 남았어요` : '다 샀어요'}
              />
            )}
            <View className="mt-3 flex-row items-center gap-2 rounded-card bg-card p-1.5 pl-4">
              <TextInput
                value={name}
                onChangeText={setName}
                onSubmitEditing={submit}
                submitBehavior="submit"
                returnKeyType="done"
                placeholder="살 것 직접 추가하기"
                placeholderTextColor={colors.textOff}
                accessibilityLabel="살 것 직접 추가하기"
                className="h-11 min-w-0 flex-1 py-0 text-text-1"
                style={[
                  { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                  font('medium'),
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="추가"
                onPress={submit}
                className="size-11 items-center justify-center rounded-cta bg-fill active:opacity-70">
                <Icon name="plus" size={20} className="text-text-1" />
              </Pressable>
            </View>

            {pantry.length > 0 && (
              <>
                <SectionTitle>집에 있는지 알려줘</SectionTitle>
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
                              if (!inList(p.name)) addShop(p.name);
                              return setSkipped([...skipped, norm(p.name)]);
                            }
                            owned.mutate(p.name, {
                              onSuccess: () => {
                                const item = inList(p.name);
                                if (item) remove.mutate(item.id, { onError });
                              },
                              onError,
                            });
                          }}
                          className="h-8 items-center justify-center rounded-chip border border-hairline px-3" // ds-ok: 선택 칩 외곽선
                        >
                          <Text variant="sub" weight="medium" tone="text2">
                            {v === 'have' ? '있어' : '사야 해'}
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
                <SectionTitle>집에 있는지 알려줘</SectionTitle>
                <Note>
                  레시피에서 담은 재료나 산 지 오래된 재료가 생기면 여기서 집에 있는지 물어봐요.
                  있다고 하면 장보기에서 빼고, 사야 하면 목록에 넣어요.
                </Note>
                <ListCard className="mt-2">
                  <LinkRow
                    title="레시피 추천 받고 재료 담기"
                    onPress={() => router.push('/knowhow/recommend')}
                  />
                </ListCard>
              </>
            )}

            {(
              [
                ['RECIPE', '레시피에서 담은 것'],
                ['MANUAL', '직접 추가한 것'],
              ] as const
            ).map(([g, title]) => {
              const items = shopping.filter((i) => i.source === g);
              if (!items.length) return null;
              return (
                <View key={g}>
                  <SectionTitle
                    action={
                      <Text variant="sub" tone="text3">
                        {items.filter((i) => !i.checked).length}개
                      </Text>
                    }>
                    {title}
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
                                담는 중
                              </Text>
                            ) : (
                              !!i.sourceName && (
                                <Text variant="meta" tone="text3">
                                  {i.sourceName}에서 담김
                                </Text>
                              )
                            )}
                          </View>
                          {!i.checked && !saving && (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel="상품 검색"
                              onPress={() => openExternalUrl(i.searchUrl).catch(onError)}
                              hitSlop={6}
                              className="size-10 items-center justify-center active:opacity-70">
                              <Icon name="externalLink" size={18} className="text-text-3" />
                            </Pressable>
                          )}
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="삭제"
                            accessibilityState={{ disabled: saving }}
                            disabled={saving}
                            onPress={() => remove.mutate(i.id, { onError })}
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
          </>
        )}
      </Screen>
    </>
  );
}
