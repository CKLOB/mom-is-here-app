import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';

import { pantryCheck, StateGate, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import {
  AppBar,
  Check,
  Cta,
  EmptyState,
  Icon,
  Illust,
  ListCard,
  Screen,
  SectionTitle,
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

export function ShoppingPage() {
  const shopping = useStore((s) => s.shopping);
  const addShop = useStore((s) => s.addShop);
  const toggleShop = useStore((s) => s.toggleShop);
  const removeShop = useStore((s) => s.removeShop);
  const showToast = useStore((s) => s.showToast);
  const setDemoState = useStore((s) => s.setDemoState);
  const { type, font, colors } = useTheme();
  const [name, setName] = useState('');
  const [pantry, setPantry] = useState<Record<string, 'have' | 'need'>>({});
  const left = shopping.filter((i) => !i.done).length;

  const submit = () => {
    if (name.trim()) {
      addShop(name.trim());
      setName('');
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={<AppBar title="장보기" onBack={goBack} />}>
        <StateGate
          skeleton="list"
          empty={
            <EmptyState
              art="basket"
              title="살 게 없어요"
              sub={'레시피에서 재료를 담거나\n직접 추가하면 여기에 모여요'}>
              <Cta tone="fill" onPress={() => setDemoState('normal')}>
                살 것 직접 추가하기
              </Cta>
            </EmptyState>
          }>
          <DetailHead
            art="basket"
            label="결제는 앱 밖에서 해요"
            title={left ? `${left}개 남았어요` : '다 샀어요'}
          />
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

          <SectionTitle>집에 있는지 알려줘</SectionTitle>
          <ListCard>
            {pantryCheck.map((p, i) => (
              <View
                key={p.id}
                className={cn('flex-row items-center gap-2 px-5 py-3.5', i > 0 && DIVIDER)}>
                <View className="min-w-0 flex-1">
                  <Text weight="medium">{p.name}</Text>
                  <Text variant="meta" tone="text3">
                    {p.note}
                  </Text>
                </View>
                {(['have', 'need'] as const).map((v) => {
                  const on = pantry[p.id] === v;
                  return (
                    <Pressable
                      key={v}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        setPantry({ ...pantry, [p.id]: v });
                        if (v === 'need') addShop(p.name);
                      }}
                      className={cn(
                        'h-8 items-center justify-center rounded-chip px-3',
                        on ? 'bg-chip-on' : 'border border-hairline', // ds-ok: 선택 칩 외곽선
                      )}>
                      <Text variant="sub" weight="medium" tone={on ? 'onAccent' : 'text2'}>
                        {v === 'have' ? '있어' : '사야 해'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ListCard>

          {(['식재료', '생필품'] as const).map((g) => {
            const items = shopping.filter((i) => i.group === g);
            return (
              <View key={g}>
                <SectionTitle
                  action={
                    <Text variant="sub" tone="text3">
                      {items.filter((i) => !i.done).length}개
                    </Text>
                  }>
                  {g}
                </SectionTitle>
                <ListCard>
                  {items.map((i, idx) => (
                    <View
                      key={i.id}
                      className={cn(
                        'flex-row items-center gap-3.5 py-3 pl-5 pr-3',
                        idx > 0 && DIVIDER,
                      )}>
                      <Check on={!!i.done} onPress={() => toggleShop(i.id)} label={i.name} />
                      <View className={cn('min-w-0 flex-1', i.done && 'opacity-40')}>
                        <Text weight="medium" className={cn(i.done && 'line-through')}>
                          {i.name}{' '}
                          <Text weight="normal" tone="text3">
                            {i.qty}
                          </Text>
                        </Text>
                        {!!i.from && (
                          <Text variant="meta" tone="text3">
                            {i.from}에서 담김
                          </Text>
                        )}
                      </View>
                      {!i.done && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="상품 검색"
                          onPress={() => showToast(`'${i.name}' 상품 검색을 열어요`)}
                          className="size-10 items-center justify-center active:opacity-70">
                          <Icon name="externalLink" size={18} className="text-text-3" />
                        </Pressable>
                      )}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="삭제"
                        onPress={() => removeShop(i.id)}
                        className="size-10 items-center justify-center active:opacity-70">
                        <Icon name="trash" size={18} className="text-text-3" />
                      </Pressable>
                    </View>
                  ))}
                </ListCard>
              </View>
            );
          })}
        </StateGate>
      </Screen>
    </KeyboardAvoidingView>
  );
}
