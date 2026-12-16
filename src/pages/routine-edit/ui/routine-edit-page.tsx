import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useStore } from '@/entities/demo';
import { dueLabel, useRoutineActions, type RoutineCategory } from '@/entities/routine';
import { motion } from '@/shared/config';
import { AppBar, BottomCTA, Cta, Field, Note, Pill, Screen, Text, Toggle } from '@/shared/ui';

/* ── 루틴 추가 (LIV-04) ─────────────────────────────
 * 서버에는 루틴 수정 API가 없고(주기는 완료 기록으로 다시 계산), 주기는 "N일마다"만 지원한다. */

const AREAS: [RoutineCategory, string][] = [
  ['LAUNDRY', '빨래'],
  ['CLEANING', '청소'],
  ['RECYCLING', '분리수거'],
  ['OTHER', '기타'],
];
const CYCLES = [
  ['1', '매일'],
  ['3', '3일마다'],
  ['7', '7일마다'],
  ['14', '14일마다'],
  ['30', '30일마다'],
] as const;
const LAST = [
  ['0', '오늘'],
  ['1', '어제'],
  ['3', '3일 전'],
  ['7', '일주일 전'],
  ['?', '기억 안 나요'],
] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const rise = FadeIn.duration(motion.rise);

export function RoutineEditPage() {
  // AI 채팅이 제안한 할 일에서 오면 이름과 때 힌트를 받는다. 사용자가 확인하고 만들어야 등록된다
  const params = useLocalSearchParams<{ name?: string; hint?: string; from?: string }>();
  const fromChat = params.from === 'chat';
  const showToast = useStore((s) => s.showToast);
  const { create } = useRoutineActions();
  const [name, setName] = useState(params.name ?? '');
  const [area, setArea] = useState<RoutineCategory>('OTHER');
  const [cycle, setCycle] = useState<string>('7');
  const [last, setLast] = useState<string>('0');
  const [remind, setRemind] = useState(true);

  const save = () => {
    const lastDoneAt =
      last === '?' ? undefined : new Date(Date.now() - Number(last) * 86_400_000).toISOString();
    create.mutate(
      { name: name.trim(), category: area, initialCycleDays: Number(cycle), lastDoneAt },
      {
        onSuccess: (r) => {
          showToast(`'${name.trim()}' 루틴을 만들었어요 · 다음 차례 ${dueLabel(r.nextDueAt)}`);
          if (fromChat && router.canGoBack()) router.back();
          else router.replace({ pathname: '/', params: { tab: 'routine' } });
        },
        onError: () => showToast('루틴을 만들지 못했어요. 다시 시도해 주세요'),
      },
    );
  };

  return (
    <>
      <Screen
        header={<AppBar title="루틴 추가" onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!name.trim() || create.isPending} onPress={save}>
              루틴 만들기
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {fromChat && (
            <Note>
              {params.hint
                ? `AI가 제안한 할 일이에요 · ${params.hint}. 분야와 주기를 확인하고 만들어 주세요.`
                : 'AI가 제안한 할 일이에요. 분야와 주기를 확인하고 만들어 주세요.'}
            </Note>
          )}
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
              {AREAS.map(([k, l]) => (
                <Pill key={k} size="md" on={area === k} onPress={() => setArea(k)}>
                  {l}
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
    </>
  );
}
