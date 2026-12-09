import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BasisTag, patterns, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { AppBar, Cta, Field, Illust, MiniBtn, Pill, Screen, Sheet, Text } from '@/shared/ui';

/* 패턴 고치기: 보기 중 고르거나 직접 입력, 또는 짐작하지 않게 끄기 */
const PATTERN_OPTIONS: Record<string, string[]> = {
  p2: ['3~4일에 한 번', '5일에 한 번', '일주일에 한 번', '2주에 한 번'],
  p3: ['월요일', '화요일', '수요일', '목요일', '금요일', '주말', '정해진 날 없음'],
  p5: ['거의 안 해요', '주 1~2회', '주 3~4회', '거의 매일'],
};

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function PatternsPage() {
  const [ok, setOk] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [off, setOff] = useState<string[]>([]);
  const [edit, setEdit] = useState<string | null>(null);
  // 닫히는 동안에도 시트 내용이 남도록 마지막으로 연 패턴을 들고 있는다
  const [shown, setShown] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const showToast = useStore((s) => s.showToast);
  const cur = patterns.find((p) => p.id === shown);
  const open = (id: string, d: string) => {
    setEdit(id);
    setShown(id);
    setDraft(d);
  };

  return (
    <Screen header={<AppBar title="짐작한 생활 패턴" onBack={back} />}>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="calendar" size={96} glow />
        </View>
        <Text variant="title" className="mt-2">
          {'완료 기록으로\n생활 패턴을 짐작했어요'}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          기기 없이 동작해서 세탁물 양이나 재고는 볼 수 없어요. 틀린 건 알려주세요.
        </Text>
      </View>
      <View className="gap-2.5 pt-3">
        {patterns.map((p) => {
          const isOff = off.includes(p.id);
          const isOk = ok.includes(p.id);
          return (
            <View
              key={p.id}
              className={cn('rounded-card bg-card px-5 py-4', isOff && 'opacity-50')}>
              <View className="flex-row items-center justify-between">
                <Text variant="meta" tone="text3">
                  {p.label}
                </Text>
                {isOff ? (
                  <Text variant="tiny" weight="medium" tone="text3">
                    짐작 안 함
                  </Text>
                ) : isOk ? (
                  <Text variant="tiny" weight="medium" tone="text2">
                    {values[p.id] ? '고침' : '확인함'}
                  </Text>
                ) : (
                  <BasisTag basis={p.basis} />
                )}
              </View>
              <Text weight="medium" className="mt-1">
                {values[p.id] ?? p.value}
              </Text>
              {(isOk || isOff) && p.basis === 'estimated' && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => open(p.id, values[p.id] ?? '')}
                  className="mt-2 self-start active:opacity-60">
                  <Text variant="sub" weight="semibold" tone="text3" className="underline">
                    다시 고치기
                  </Text>
                </Pressable>
              )}
              {p.basis === 'estimated' && !isOk && !isOff && (
                <View className="mt-3 flex-row gap-2">
                  <View className="flex-1">
                    <MiniBtn active onPress={() => setOk([...ok, p.id])}>
                      맞아요
                    </MiniBtn>
                  </View>
                  <View className="flex-1">
                    <MiniBtn onPress={() => open(p.id, '')}>고칠래요</MiniBtn>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <Sheet visible={!!edit} onClose={() => setEdit(null)}>
        {cur && (
          <>
            <Text variant="meta" tone="text3">
              {cur.label} · 지금 짐작: {cur.value}
            </Text>
            <Text variant="head" className="mt-1">
              실제로는 어때요?
            </Text>
            <View className="mt-4 flex-row flex-wrap gap-2">
              {(PATTERN_OPTIONS[cur.id] ?? []).map((o) => (
                <Pill key={o} size="md" on={draft === o} onPress={() => setDraft(o)}>
                  {o}
                </Pill>
              ))}
            </View>
            <View className="mt-3">
              <Field
                value={draft}
                onChangeText={setDraft}
                placeholder="직접 쓰기 (예: 격주 토요일)"
              />
            </View>
            <Text variant="meta" tone="text3" className="mt-2">
              고친 내용은 기록으로 바뀌고, 이걸 기준으로 알림을 다시 맞춰요.
            </Text>
            <Cta
              className="mt-5"
              disabled={!draft.trim()}
              onPress={() => {
                setValues({ ...values, [cur.id]: draft.trim() });
                setOk([...new Set([...ok, cur.id])]);
                setOff(off.filter((x) => x !== cur.id));
                setEdit(null);
                showToast('고쳤어요. 알림도 다시 맞출게요');
              }}>
              저장
            </Cta>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setOff([...new Set([...off, cur.id])]);
                setEdit(null);
                showToast('이 패턴은 짐작하지 않을게요');
              }}
              className="mt-2 h-11 w-full items-center justify-center active:opacity-60">
              <Text variant="sub" weight="medium" tone="text3">
                이건 짐작하지 말아줘
              </Text>
            </Pressable>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
