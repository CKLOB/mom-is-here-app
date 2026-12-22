import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  dailyLimit,
  intensityToLevel,
  levelToIntensity,
  snoozedUntil,
  toHM,
  useNotificationSetting,
  useUpdateNotificationSetting,
} from '@/entities/notification';
import { usePermission } from '@/features/permission';
import { requestPushPermission } from '@/features/push-token';
import {
  AppBar,
  Avatar,
  Banner,
  Chips,
  Icon,
  ListCard,
  Row,
  Screen,
  SectionTitle,
  Text,
  Toggle,
} from '@/shared/ui';

import { TimeSheet } from './time-sheet';

const LEVELS = [
  { v: 1, name: '살살', sample: '분리수거 오늘이야. 시간 날 때 해줘.' },
  { v: 2, name: '적당히', sample: '분리수거 오늘이야. 약속 가기 전에 내놓고 가자.' },
  { v: 3, name: '확실히', sample: '분리수거 오늘이 배출일이야! 지난주도 못 냈으니 오늘은 꼭.' },
] as const;

type QuietKey = 'quietFrom' | 'quietTo';
const QUIET_TITLE: Record<QuietKey, string> = {
  quietFrom: '조용한 시간 시작',
  quietTo: '조용한 시간 끝',
};

const untilLabel = (d: Date, now = new Date()) => {
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return d.toDateString() === now.toDateString() ? hm : `내일 ${hm}`;
};

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function NagSettingsPage() {
  const s = useStore();
  const push = usePermission('push');
  const { data: server } = useNotificationSetting();
  const update = useUpdateNotificationSetting();
  const level = server ? intensityToLevel(server.intensity) : s.nagLevel;
  const quietVal: Record<QuietKey, string> = {
    quietFrom: toHM(server?.quietHoursStart) ?? s.quietFrom,
    quietTo: toHM(server?.quietHoursEnd) ?? s.quietTo,
  };
  const enabled = server?.enabled ?? true;
  const snoozed = snoozedUntil(server);
  const save = (patch: { enabled?: boolean; level?: 1 | 2 | 3; from?: string; to?: string }) => {
    const next = {
      enabled: patch.enabled ?? enabled,
      intensity: levelToIntensity(patch.level ?? level),
      quietHoursStart: patch.from ?? quietVal.quietFrom,
      quietHoursEnd: patch.to ?? quietVal.quietTo,
    };
    update.mutate(next, { onError: () => s.showToast('저장하지 못했어요. 다시 시도해 주세요') });
  };
  const [quiet, setQuiet] = useState<QuietKey | null>(null);
  const [quietLast, setQuietLast] = useState<QuietKey>('quietFrom');
  const [quietKey, setQuietKey] = useState(0);
  const lv = LEVELS.find((l) => l.v === level) ?? LEVELS[1];
  const openQuiet = (k: QuietKey) => {
    setQuietLast(k);
    setQuietKey((n) => n + 1);
    setQuiet(k);
  };

  const timeBtn = (k: QuietKey) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={QUIET_TITLE[k]}
      onPress={() => openQuiet(k)}
      className="h-9 justify-center rounded-inset bg-fill px-2 active:opacity-70">
      <Text variant="sub">{quietVal[k]}</Text>
    </Pressable>
  );

  return (
    <Screen header={<AppBar title="잔소리 · 알림" onBack={back} />}>
      {s.perms.push !== 'granted' && (
        <View className="mb-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">
              휴대폰 알림이 {s.perms.push === 'denied' ? '꺼져 있어요' : '아직 꺼져 있어요'}
            </Text>
            <Text variant="sub" tone="text2">
              지금은 앱을 열어야 알림을 볼 수 있어요
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              push.request(async () => {
                await requestPushPermission();
                const on = useStore.getState().perms.push === 'granted';
                s.showToast(on ? '알림을 켰어요' : '휴대폰 설정에서 알림을 켜 주세요');
              })
            }
            className="h-9 shrink-0 justify-center rounded-chip bg-accent-soft px-3.5 active:opacity-70">
            <Text variant="sub" weight="semibold" tone="accentInk">
              켜기
            </Text>
          </Pressable>
        </View>
      )}
      <ListCard className="mb-3">
        <View className="flex-row items-center gap-3 px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">알림 받기</Text>
            <Text variant="sub" tone="text2">
              {!enabled
                ? '잔소리와 가족 답장 알림을 모두 보내지 않아요'
                : snoozed
                  ? `${untilLabel(snoozed)}까지 잔소리를 쉬고 있어요`
                  : '잔소리와 가족 답장을 알려줘요'}
            </Text>
          </View>
          <Toggle label="알림 받기" on={enabled} onChange={() => save({ enabled: !enabled })} />
        </View>
        <Row
          title="휴대폰 알림 설정"
          sub="소리 · 잠금 화면 표시 · 알림 끄기는 휴대폰에서 바꿔요"
          right={<Icon name="chevronRight" size={20} className="text-text-off" />}
          onPress={() => Linking.openSettings().catch(() => s.showToast('설정을 열지 못했어요'))}
          divider
        />
      </ListCard>
      <View className="rounded-card bg-card pb-5">
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          잔소리 강도
        </Text>
        <Chips
          items={LEVELS.map((l) => [String(l.v), l.name] as const)}
          value={String(level)}
          onChange={(v) => {
            const n = Number(v) as 1 | 2 | 3;
            s.set({ nagLevel: n });
            save({ level: n });
          }}
        />
        <View className="mx-5 flex-row items-start gap-3 rounded-inset bg-inset p-4">
          <Avatar name="엄빠" ai size={28} />
          <Text className="flex-1">{lv.sample}</Text>
        </View>
        <Text variant="meta" tone="text3" className="mx-5 mt-3">
          어떤 강도에서도 비난하거나 창피 주는 말은 쓰지 않아요.
        </Text>
      </View>
      <View className="mt-3">
        <Banner
          icon="bellFill"
          title="잠금 화면 알림 미리보기"
          sub="강도별로 어떻게 오는지 보기"
          onPress={() => router.push('/my/push')}
        />
      </View>

      <SectionTitle>횟수와 시간</SectionTitle>
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">하루 최대</Text>
            <Text variant="sub" tone="text2">
              잔소리 강도에 따라 정해져요
            </Text>
          </View>
          <Text weight="semibold">{dailyLimit(levelToIntensity(level))}회</Text>
        </View>
        {/* ds-ok: 리스트 행 구분선 */}
        <View className="flex-row items-center gap-2 border-t border-divider px-5 py-4">
          <Text weight="medium" className="flex-1">
            조용한 시간
          </Text>
          {timeBtn('quietFrom')}
          <Text tone="text3">~</Text>
          {timeBtn('quietTo')}
        </View>
      </ListCard>

      {push.sheet}
      <TimeSheet
        key={quietKey}
        visible={!!quiet}
        title={QUIET_TITLE[quietLast]}
        value={quietVal[quietLast]}
        onSave={(v) => {
          s.set({ [quietLast]: v });
          save(quietLast === 'quietFrom' ? { from: v } : { to: v });
        }}
        onClose={() => setQuiet(null)}
      />
    </Screen>
  );
}
