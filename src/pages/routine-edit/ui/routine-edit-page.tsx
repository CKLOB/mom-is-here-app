import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useStore, type Chore } from '@/entities/demo';
import { motion } from '@/shared/config';
import { AppBar, BottomCTA, Cta, Field, Note, Pill, Screen, Text, Toggle } from '@/shared/ui';

/* ── 루틴 추가 · 고치기 (LIV-04) ───────────────────── */

const AREAS: Chore['area'][] = ['세탁', '청소', '주방', '생활'];
const CYCLES = [
  ['1', '매일'],
  ['3', '3일마다'],
  ['7', '7일마다'],
  ['14', '14일마다'],
  ['30', '30일마다'],
  ['days', '요일 지정'],
] as const;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const LAST = [
  ['0', '오늘'],
  ['1', '어제'],
  ['3', '3일 전'],
  ['7', '일주일 전'],
  ['?', '기억 안 나요'],
] as const;
const dayLabel = (d: number) => (d <= 0 ? '오늘' : d === 1 ? '내일' : `12월 ${4 + d}일`);

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const rise = FadeIn.duration(motion.rise);

export function RoutineEditPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const s = useStore();
  const cur = s.chores.find((c) => c.id === id);
  const isNew = !id || id === 'new';
  const parsed = cur?.cycle.match(/^(\d+)일마다$/)?.[1];
  const [name, setName] = useState(cur?.name ?? '');
  const [area, setArea] = useState<Chore['area']>(cur?.area ?? '생활');
  const [cycle, setCycle] = useState<string>(
    cur
      ? cur.cycle.startsWith('매주')
        ? 'days'
        : cur.cycle === '매일'
          ? '1'
          : (parsed ?? '7')
      : '7',
  );
  const [days, setDays] = useState<string[]>(
    cur?.cycle.startsWith('매주') ? cur.cycle.replace('매주 ', '').split('·') : ['토'],
  );
  const [last, setLast] = useState<string>(cur ? (cur.basis === 'estimated' ? '?' : '3') : '0');
  const [remind, setRemind] = useState(true);
  if (!isNew && !cur) return <Redirect href={{ pathname: '/', params: { tab: 'routine' } }} />;

  const save = () => {
    const n = cycle === 'days' ? 7 : Number(cycle);
    const ago = last === '?' ? Math.round(n / 2) : Number(last);
    const dday = cycle === 'days' ? 1 : Math.max(0, n - ago);
    s.saveChore({
      id: cur?.id ?? 'c' + Date.now(),
      name: name.trim(),
      area,
      cycle:
        cycle === 'days'
          ? `매주 ${days.join('·')}`
          : (CYCLES.find(([k]) => k === cycle)?.[1] ?? ''),
      last: last === '?' ? '모름' : (LAST.find(([k]) => k === last)?.[1] ?? ''),
      next: dayLabel(dday),
      dday,
      basis: last === '?' ? 'estimated' : 'observed',
    });
    s.showToast(
      isNew
        ? `'${name.trim()}' 루틴을 만들었어요 · 다음 차례 ${dayLabel(dday)}`
        : '고쳤어요. 다음 차례를 다시 계산했어요',
    );
    router.replace({ pathname: '/', params: { tab: 'routine' } });
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<AppBar title={isNew ? '루틴 추가' : '루틴 고치기'} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!name.trim() || (cycle === 'days' && !days.length)} onPress={save}>
              {isNew ? '루틴 만들기' : '저장'}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          <View className="rounded-card bg-card p-5">
            <Field
              label="무엇을 할까요?"
              value={name}
              onChangeText={setName}
              placeholder="예: 빨래, 화장실 청소, 화분 물 주기"
            />
            <Text variant="meta" tone="text3" className="mt-5">
              분야
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {AREAS.map((a) => (
                <Pill key={a} size="md" on={area === a} onPress={() => setArea(a)}>
                  {a}
                </Pill>
              ))}
            </View>
          </View>
          <View className="rounded-card bg-card p-5">
            <Text variant="meta" tone="text3">
              얼마나 자주?
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {CYCLES.map(([k, l]) => (
                <Pill key={k} size="md" on={cycle === k} onPress={() => setCycle(k)}>
                  {l}
                </Pill>
              ))}
            </View>
            {cycle === 'days' && (
              <Animated.View entering={rise}>
                <View className="mt-3 flex-row gap-1.5">
                  {DAYS.map((d) => {
                    const on = days.includes(d);
                    return (
                      <View key={d} className="flex-1">
                        <Pill
                          on={on}
                          onPress={() =>
                            setDays(
                              on
                                ? days.filter((x) => x !== d)
                                : DAYS.filter((x) => x === d || days.includes(x)),
                            )
                          }>
                          {d}
                        </Pill>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            )}
            <Text variant="meta" tone="text3" className="mt-5">
              마지막으로 한 날
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {LAST.map(([k, l]) => (
                <Pill key={k} size="md" on={last === k} onPress={() => setLast(k)}>
                  {l}
                </Pill>
              ))}
            </View>
            {last === '?' && (
              <Animated.View entering={rise}>
                <Note className="mt-3">
                  괜찮아요. 일단 짐작으로 잡아두고 ‘추정’으로 표시할게요. 한 번 완료하면 기록으로
                  바뀌어요.
                </Note>
              </Animated.View>
            )}
          </View>
          <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
            <View className="flex-1">
              <Text weight="medium">차례가 되면 알려주기</Text>
              <Text variant="sub" tone="text2" className="mt-0.5">
                잔소리 · 알림 설정의 강도와 조용한 시간을 따라요
              </Text>
            </View>
            <Toggle label="차례 알림" on={remind} onChange={() => setRemind(!remind)} />
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
