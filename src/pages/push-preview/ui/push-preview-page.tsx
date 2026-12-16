import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { dailyLimit, levelToIntensity } from '@/entities/notification';
import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { AppBar, Image, ListCard, Note, Pill, Screen, SectionTitle, Text } from '@/shared/ui';

/* ── 푸시 알림 미리보기 (LIV-03, 앱 전용) ─────────────── */

type Level = 1 | 2 | 3;

const PUSH: Record<Level, { title: string; body: string }[]> = {
  1: [
    { title: '분리수거 오늘이야', body: '시간 날 때 내놔 줘.' },
    { title: '15시부터 비 소식', body: '나갈 때 우산 하나 챙기면 좋겠어.' },
  ],
  2: [
    { title: '분리수거 오늘이야', body: '약속 가기 전에 내놓고 가자.' },
    { title: '15시부터 비 와', body: '현관에 우산 미리 꺼내 두자.' },
  ],
  3: [
    { title: '분리수거 오늘이 배출일!', body: '지난주도 못 냈으니 오늘은 꼭.' },
    { title: '15시부터 비 60%', body: '우산 꼭. 19시 홍대 약속도 있어.' },
  ],
};
const LEVELS = [
  [1, '살살'],
  [2, '적당히'],
  [3, '확실히'],
] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

type CardProps = {
  title: string;
  body: string;
  time: string;
  divider?: boolean;
  actions?: boolean;
};

function PushCard({ title, body, time, divider, actions = true }: CardProps) {
  const showToast = useStore((s) => s.showToast);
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
        {title}
      </Text>
      <Text variant="sub" tone="text2">
        {body}
      </Text>
      {actions && (
        <View className="mt-2.5 flex-row gap-2">
          <Pill on={false} onPress={() => showToast('완료로 기록했어요')}>
            했어
          </Pill>
          <Pill on={false} onPress={() => showToast('1시간 뒤에 다시 알려줄게요')}>
            1시간 뒤
          </Pill>
          <Pill on={false} onPress={() => showToast('오늘은 이 알림을 끌게요')}>
            오늘 그만
          </Pill>
        </View>
      )}
    </View>
  );
}

export function PushPreviewPage() {
  const s = useStore();
  const [level, setLevel] = useState<Level>(s.nagLevel);

  return (
    <Screen header={<AppBar title="알림 미리보기" onBack={back} />}>
      <Note>
        잠금 화면에 이렇게 보여요. 알림에서 바로 ‘했어 · 1시간 뒤 · 오늘 그만’을 고를 수 있어요.
      </Note>
      <View className="mt-3 rounded-card bg-card pb-1">
        <Text variant="meta" tone="text3" className="px-5 pt-4">
          잔소리 강도
        </Text>
        <View className="flex-row gap-2 px-5 py-3">
          {LEVELS.map(([v, l]) => (
            <Pill key={v} on={level === v} onPress={() => setLevel(v)}>
              {l}
            </Pill>
          ))}
        </View>
      </View>

      <SectionTitle>오전 8:00 · 아침 브리핑</SectionTitle>
      <ListCard>
        {PUSH[level].map((p, i) => (
          <PushCard key={p.title} title={p.title} body={p.body} time="오전 8:00" divider={i > 0} />
        ))}
      </ListCard>

      <SectionTitle>
        조용한 시간 {s.quietFrom}~{s.quietTo}
      </SectionTitle>
      <ListCard>
        <PushCard
          title="밤사이 알림 2개를 모아뒀어요"
          body="아빠 답장 · 내일 건강검진 금식 안내"
          time="오전 8:00"
          actions={false}
        />
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        조용한 시간에 생긴 알림은 소리 없이 모았다가 아침에 한 번에 보여요. 하루 최대{' '}
        {dailyLimit(levelToIntensity(level))}회를 넘기지 않아요.
      </Text>

      <SectionTitle>가족 · AI</SectionTitle>
      <ListCard>
        <PushCard
          title="엄마가 답장했어요"
          body="무생채 할 때 물이 많이 나와요"
          time="오후 9:10"
          actions={false}
        />
        <PushCard
          title="엄빠 AI · 오늘 할 일 2개 남았어요"
          body="AI가 보낸 알림이에요"
          time="오후 6:00"
          divider
          actions={false}
        />
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        실제 사람이 보낸 알림과 AI가 보낸 알림을 제목으로 구분해요.
      </Text>
    </Screen>
  );
}
