import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  dailyLimit,
  intensityToLevel,
  levelToIntensity,
  toHM,
  useNotificationSetting,
} from '@/entities/notification';
import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { AppBar, Image, ListCard, Note, Pill, Screen, SectionTitle, Text } from '@/shared/ui';

/* ── 푸시 알림 미리보기 (LIV-03, 앱 전용) ─────────────── */

type Level = 1 | 2 | 3;

// 서버는 모든 알림을 제목 '엄빠'로 보낸다. 잔소리 본문은 AI가 강도에 맞춰 쓴다
const TITLE = '엄빠';

const NAGS: Record<Level, string[]> = {
  1: ['분리수거, 시간 되면 살펴봐 줘.', '빨래 돌린 지 일주일 됐어. 여유 될 때 해 줘.'],
  2: ['분리수거 할 때가 됐어. 오늘 내놓자.', '빨래 돌릴 때 됐어. 저녁에 돌려 두자.'],
  3: ['분리수거 아직이지? 지금 내놓고 와!', '빨래 사흘째 밀렸어. 오늘은 꼭 돌려!'],
};
const LEVELS = [
  [1, '살살'],
  [2, '적당히'],
  [3, '확실히'],
] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

function PushCard({ body, time, divider }: { body: string; time: string; divider?: boolean }) {
  return (
    <View
      className={cn(
        'px-4 py-3.5',
        divider && 'border-t border-divider', // ds-ok: 리스트 행 구분선
      )}>
      <View className="flex-row items-center gap-2">
        <Image source={brandImages.fav} className="size-5 rounded-tag" />
        <Text variant="meta" tone="text3">
          엄마왔다
        </Text>
        <Text variant="meta" tone="text3" className="ml-auto">
          {time}
        </Text>
      </View>
      <Text weight="semibold" className="mt-1.5">
        {TITLE}
      </Text>
      <Text variant="sub" tone="text2">
        {body}
      </Text>
    </View>
  );
}

export function PushPreviewPage() {
  const s = useStore();
  const { data: server } = useNotificationSetting();
  const [picked, setPicked] = useState<Level>();
  const level = picked ?? (server ? intensityToLevel(server.intensity) : s.nagLevel);
  const quietFrom = toHM(server?.quietHoursStart) ?? s.quietFrom;
  const quietTo = toHM(server?.quietHoursEnd) ?? s.quietTo;

  return (
    <Screen header={<AppBar title="알림 미리보기" onBack={back} />}>
      <Note>
        {server?.enabled === false
          ? '지금은 알림 받기가 꺼져 있어 아무 알림도 오지 않아요. 켜면 잠금 화면에 이렇게 보여요.'
          : '잠금 화면에 이렇게 보여요.'}
      </Note>
      <View className="mt-3 rounded-card bg-card pb-1">
        <Text variant="meta" tone="text3" className="px-5 pt-4">
          잔소리 강도
        </Text>
        <View className="flex-row gap-2 px-5 py-3">
          {LEVELS.map(([v, l]) => (
            <Pill key={v} on={level === v} onPress={() => setPicked(v)}>
              {l}
            </Pill>
          ))}
        </View>
      </View>

      <SectionTitle>잔소리</SectionTitle>
      <ListCard>
        {NAGS[level].map((body, i) => (
          <PushCard key={body} body={body} time={i ? '오전 10:00' : '오전 9:00'} divider={i > 0} />
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        매시 정각에 할 때가 지난 루틴을 살펴보고 알려줘요. 같은 루틴은 하루 한 번, 하루 최대{' '}
        {dailyLimit(levelToIntensity(level))}회까지만 보내요.
      </Text>

      <SectionTitle>
        조용한 시간 {quietFrom}~{quietTo}
      </SectionTitle>
      <Text variant="sub" tone="text2" className="px-1">
        이 시간에는 잔소리를 보내지 않아요. 모아 두었다가 나중에 보내지도 않아요.
      </Text>

      <SectionTitle>가족</SectionTitle>
      <ListCard>
        <PushCard body="부모님이 질문에 답했어요." time="오후 9:10" />
        <PushCard
          body="자녀가 생활 질문을 보냈어요. 답변을 남겨 주세요."
          time="오후 8:40"
          divider
        />
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        질문과 답변 알림은 조용한 시간에도 바로 와요.
      </Text>
    </Screen>
  );
}
