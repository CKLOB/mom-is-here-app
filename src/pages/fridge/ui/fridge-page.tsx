import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
  type DimensionValue,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { BasisTag, recipes, useStore, type Basis } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import {
  AppBar,
  BottomCTA,
  Cta,
  Field,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  StepCard,
  Text,
  Tile,
  TileGrid,
  Toggle,
} from '@/shared/ui';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

/* 냉장고 사진으로 재료 알아보기: 찍기 → 알아보는 중 → 재료 확인 → 만들 수 있는 요리
   사진은 보이는 재료만 짐작한다. 수량·소비기한·신선도는 판단하지 않는다 (기획 08-screens 04) */
type Item = { id: string; name: string; qty: string; basis: Basis; note?: string };

const FOUND: Item[] = [
  { id: 'milk', name: '우유', qty: '1개', basis: 'observed' },
  { id: 'egg', name: '계란', qty: '6개', basis: 'estimated', note: '칸에 가려 개수는 짐작이에요' },
  { id: 'kimchi', name: '김치', qty: '1통', basis: 'observed' },
  { id: 'onion', name: '대파', qty: '1/2대', basis: 'observed' },
  {
    id: 'tofu',
    name: '두부',
    qty: '1모',
    basis: 'estimated',
    note: '포장이 가려져 확실하지 않아요',
  },
  { id: 'paste', name: '고추장', qty: '1통', basis: 'observed' },
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function FridgePage() {
  const addShop = useStore((s) => s.addShop);
  const showToast = useStore((s) => s.showToast);
  const familyRecipes = useStore((s) => s.familyRecipes);
  const camera = usePermission('camera');
  const { type, font, colors } = useTheme();
  const [step, setStep] = useState<'camera' | 'scanning' | 'result'>('camera');
  const [manual, setManual] = useState(false);
  const [keep, setKeep] = useState(false);
  const [items, setItems] = useState<Item[]>(FOUND);
  const [added, setAdded] = useState('');
  // 시트가 닫히는 동안 내용이 비지 않게 마지막 항목을 들고 있는다
  const [edit, setEdit] = useState<Item | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editKey, setEditKey] = useState(0);

  useEffect(() => {
    if (step !== 'scanning') return;
    const t = setTimeout(() => setStep('result'), 1800);
    return () => clearTimeout(t);
  }, [step]);

  const typeIn = () => {
    setManual(true);
    setItems([]);
    setStep('result');
  };
  const scan = () => {
    setManual(false);
    setItems(FOUND);
    setStep('scanning');
  };

  if (step !== 'result') {
    const scanning = step === 'scanning';
    return (
      <>
        <Screen
          header={<AppBar title="냉장고 사진으로 물어보기" onBack={goBack} />}
          footer={
            <BottomCTA>
              <View className="gap-2">
                <Cta icon="camera" disabled={scanning} onPress={() => camera.request(scan, typeIn)}>
                  사진 찍기
                </Cta>
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Cta tone="fill" disabled={scanning} onPress={scan}>
                      앨범에서 고르기
                    </Cta>
                  </View>
                  <View className="flex-1">
                    <Cta tone="fill" disabled={scanning} onPress={typeIn}>
                      직접 입력
                    </Cta>
                  </View>
                </View>
              </View>
            </BottomCTA>
          }>
          <View accessibilityLiveRegion="polite">
            <StepCard
              art="basket"
              title={scanning ? '재료를 알아보는 중이에요' : '냉장고 안을 찍어 주세요'}
              sub={
                scanning
                  ? '보통 2~3초면 끝나요'
                  : '찍은 사진에서 재료를 찾아 만들 수 있는 요리를 알려줘요'
              }>
              {scanning ? (
                <View className="gap-2.5" accessibilityState={{ busy: true }}>
                  {(['70%', '45%', '60%'] as const).map((w) => (
                    <PulseBar key={w} width={w} />
                  ))}
                </View>
              ) : (
                <Note>
                  문을 활짝 열고 칸이 다 보이게 찍어 주세요. 보이는 재료만 찾고, 소비기한이나
                  상했는지는 알 수 없어요.
                </Note>
              )}
            </StepCard>
          </View>
          {!scanning && (
            <View className="mt-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
              <View className="min-w-0 flex-1">
                <Text weight="medium">
                  사진 보관하기{' '}
                  <Text variant="sub" weight="medium" tone="text3">
                    선택
                  </Text>
                </Text>
                <Text variant="sub" tone="text2" className="mt-0.5">
                  {keep
                    ? '지난 냉장고 사진을 다시 볼 수 있어요. 마이에서 지울 수 있어요.'
                    : '끄면 재료를 찾은 뒤 사진을 바로 지워요'}
                </Text>
              </View>
              <Toggle label="사진 보관하기" on={keep} onChange={() => setKeep(!keep)} />
            </View>
          )}
        </Screen>
        {camera.sheet}
      </>
    );
  }

  const names = items.map((i) => i.name);
  const ideas = [...familyRecipes, ...recipes]
    .map((r) => ({
      r,
      need: r.ingredients.filter((g) => !g.have && !names.some((n) => g.name.includes(n))),
    }))
    .sort(
      (a, b) =>
        Number(b.r.source.type === 'family') - Number(a.r.source.type === 'family') ||
        a.need.length - b.need.length,
    );

  const addItem = () => {
    if (added.trim()) {
      setItems([
        ...items,
        { id: 'u' + Date.now(), name: added.trim(), qty: '', basis: 'observed' },
      ]);
      setAdded('');
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={
          <AppBar
            title={manual ? '재료 직접 입력' : '찾은 재료'}
            onBack={goBack}
            right={
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setItems(FOUND);
                  setStep('camera');
                }}
                className="h-10 justify-center px-2 active:opacity-70">
                <Text variant="sub" weight="semibold" tone="text2">
                  {manual ? '사진으로' : '다시 찍기'}
                </Text>
              </Pressable>
            }
          />
        }
        contentClassName="pb-6"
        footer={
          <BottomCTA>
            <Cta disabled={!items.length} onPress={() => router.push('/parents')}>
              엄빠에게 이 재료로 물어보기
            </Cta>
          </BottomCTA>
        }>
        {manual ? (
          <StepCard
            art="basket"
            title="냉장고에 뭐가 있어요?"
            sub="생각나는 것만 적어도 돼요. 적은 재료로 만들 수 있는 요리를 찾아요."
          />
        ) : (
          <StepCard
            art="basket"
            title={`재료 ${items.length}개를 찾았어요`}
            sub="사진으로 짐작한 거라 틀릴 수 있어요. 눌러서 이름이나 양을 고치고, 없는 건 빼 주세요."
          />
        )}

        {items.length > 0 && (
          <>
            <SectionTitle>{manual ? '적은 재료' : '이렇게 찾았어요'}</SectionTitle>
            <ListCard>
              {items.map((i, idx) => (
                <View
                  key={i.id}
                  className={cn('flex-row items-center gap-2 py-3 pl-5 pr-2', idx > 0 && DIVIDER)}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${i.name} 고치기`}
                    onPress={() => {
                      setEdit(i);
                      setEditKey((k) => k + 1);
                      setEditOpen(true);
                    }}
                    className="min-w-0 flex-1 active:opacity-70">
                    <View className="flex-row flex-wrap items-center gap-2">
                      <Text weight="medium">{i.name}</Text>
                      <Text tone="text3">{i.qty || '양 모름'}</Text>
                      {i.basis === 'estimated' && <BasisTag basis="estimated" />}
                    </View>
                    {!!i.note && (
                      <Text variant="sub" tone="text2" className="mt-0.5">
                        {i.note}
                      </Text>
                    )}
                  </Pressable>
                  {i.basis === 'estimated' && (
                    <MiniBtn
                      onPress={() =>
                        setItems(
                          items.map((x) =>
                            x.id === i.id ? { ...x, basis: 'observed', note: undefined } : x,
                          ),
                        )
                      }>
                      맞아요
                    </MiniBtn>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${i.name} 빼기`}
                    onPress={() => setItems(items.filter((x) => x.id !== i.id))}
                    className="size-10 items-center justify-center active:opacity-70">
                    <Icon name="close" size={18} className="text-text-3" />
                  </Pressable>
                </View>
              ))}
            </ListCard>
          </>
        )}

        <View className="mt-3 flex-row items-center gap-2 rounded-card bg-card p-1.5 pl-4">
          <TextInput
            value={added}
            onChangeText={setAdded}
            onSubmitEditing={addItem}
            submitBehavior="submit"
            returnKeyType="done"
            placeholder={manual ? '재료 이름 (예: 계란)' : '못 찾은 재료 추가하기'}
            placeholderTextColor={colors.textOff}
            accessibilityLabel={manual ? '재료 이름' : '못 찾은 재료 추가하기'}
            className="h-11 min-w-0 flex-1 py-0 text-text-1"
            style={[
              { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
              font('medium'),
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="추가"
            onPress={addItem}
            className="size-11 items-center justify-center rounded-cta bg-fill active:opacity-70">
            <Icon name="plus" size={20} className="text-text-1" />
          </Pressable>
        </View>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          소비기한, 알레르기 성분, 상했는지는 사진으로 알 수 없어요. 먹기 전에 꼭 직접 확인해
          주세요.
        </Text>

        {items.length > 0 && (
          <>
            <SectionTitle>이걸로 만들 수 있어요</SectionTitle>
            <TileGrid>
              {ideas.map(({ r, need }) => (
                <Tile
                  key={r.id}
                  art={<Illust name="pot" size={80} />}
                  label={r.source.type === 'family' ? `From. ${r.by}` : '공통 레시피'}
                  title={r.title}
                  date={
                    need.length
                      ? `${need.map((n) => n.name).join(', ')} 사면 돼요`
                      : '지금 재료로 바로 돼요'
                  }
                  onPress={() => router.push(`/knowhow/recipe/${r.id}`)}
                  moreIcon="plus"
                  moreLabel="모자란 재료 장보기에 담기"
                  onMore={
                    need.length
                      ? () => {
                          need.forEach((n) => addShop(n.name));
                          showToast(`${need.length}개를 장보기에 담았어요`);
                        }
                      : undefined
                  }
                />
              ))}
            </TileGrid>
          </>
        )}
      </Screen>
      <Sheet visible={editOpen} onClose={() => setEditOpen(false)}>
        {edit && (
          <ItemForm
            key={editKey}
            item={edit}
            onSave={(n) => {
              setItems(
                items.map((x) =>
                  x.id === n.id ? { ...n, basis: 'observed', note: undefined } : x,
                ),
              );
              setEditOpen(false);
            }}
          />
        )}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function ItemForm({ item, onSave }: { item: Item; onSave: (i: Item) => void }) {
  const [name, setName] = useState(item.name);
  const [qty, setQty] = useState(item.qty);
  return (
    <>
      <Text variant="head">재료 고치기</Text>
      <View className="mt-4 gap-3">
        <Field label="이름" value={name} onChangeText={setName} />
        <Field
          label="양"
          value={qty}
          onChangeText={setQty}
          placeholder="예: 3개, 반 모, 모름"
          hint="정확하지 않아도 괜찮아요"
        />
      </View>
      <Cta
        className="mt-6"
        disabled={!name.trim()}
        onPress={() => onSave({ ...item, name: name.trim(), qty: qty.trim() })}>
        저장
      </Cta>
    </>
  );
}

/** 알아보는 중 자리 표시 막대 (웹 animate-pulse) */
function PulseBar({ width }: { width: DimensionValue }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, { duration: 1000 }), -1, true);
  }, [opacity]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[anim, { width }]}>
      <View className="h-4 rounded-inset bg-muted" />
    </Animated.View>
  );
}
