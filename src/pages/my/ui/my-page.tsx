import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { usePersonas } from '@/entities/ai-persona';
import { styles, useStore } from '@/entities/demo';
import { useMyProfile } from '@/entities/member';
import { dailyLimit, useNotificationSetting } from '@/entities/notification';
import { usePermission } from '@/features/permission';
import {
  Avatar,
  Chips,
  Icon,
  LinkRow,
  ListCard,
  Screen,
  SectionTitle,
  Text,
  Toggle,
} from '@/shared/ui';

import { NameSheet } from './name-sheet';
import { RegionSheet } from './region-sheet';

type SheetKind = 'region' | 'name';

export function MyPage() {
  const s = useStore();
  const notif = useNotificationSetting().data;
  const nagSub = !notif
    ? '잔소리 강도 · 조용한 시간'
    : notif.enabled
      ? `하루 최대 ${dailyLimit(notif.intensity)}회`
      : '꺼져 있어요';
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [regionKey, setRegionKey] = useState(0);
  const [nameKey, setNameKey] = useState(0);
  const profile = useMyProfile().data;
  const personas = usePersonas();
  const myName = profile?.displayName ?? '내 계정';
  const calendar = usePermission('calendar');
  const close = () => {
    setSheet(null);
  };
  const go = (to: Href) => router.push(to);

  return (
    <Screen
      header={
        <View className="h-14 justify-center px-5">
          <Text variant="title" accessibilityRole="header">
            마이
          </Text>
        </View>
      }>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="가족에게 보이는 이름 바꾸기"
        disabled={!profile}
        onPress={() => {
          setNameKey((k) => k + 1);
          setSheet('name');
        }}
        className="flex-row items-center gap-4 rounded-card bg-card p-5 active:opacity-80">
        <Avatar name={myName} size={52} />
        <View className="min-w-0 flex-1">
          <Text variant="head" numberOfLines={1}>
            {myName}
          </Text>
          <Text variant="sub" tone="text3">
            {s.region}
          </Text>
        </View>
        {!!profile && <Icon name="chevronRight" size={20} className="text-text-off" />}
      </Pressable>

      <SectionTitle>엄빠 AI 말투</SectionTitle>
      <View className="rounded-card bg-card pb-5">
        <Chips
          items={styles.map((x) => [x.id, x.name] as const)}
          value={s.style}
          onChange={s.setStyle}
        />
        <View className="mx-5 flex-row items-start gap-3 rounded-inset bg-inset p-4">
          <Avatar name="엄빠" ai size={28} />
          <Text className="flex-1">{styles.find((x) => x.id === s.style)?.sample}</Text>
        </View>
      </View>

      <SectionTitle>생활 케어</SectionTitle>
      <ListCard>
        <LinkRow title="잔소리 · 알림" sub={nagSub} onPress={() => go('/my/nag')} />
        <LinkRow
          title="내 AI 엄마"
          sub={personas.data ? `${personas.data.length}명` : undefined}
          onPress={() => go('/my/personas')}
          divider
        />
        <LinkRow
          title="엄마 안부 전화"
          sub={s.checkIn.enabled ? '켜짐' : '꺼짐'}
          onPress={() => go('/my/check-in')}
          divider
        />
        <LinkRow
          title="짐작한 생활 패턴"
          sub="확인 2개"
          onPress={() => go('/my/patterns')}
          divider
        />
        {/* ds-ok: 리스트 행 구분선 */}
        <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
          <Text weight="medium" className="flex-1">
            캘린더 연동
          </Text>
          <Toggle
            label="캘린더 연동"
            on={s.calendarLinked}
            onChange={() => {
              if (s.calendarLinked) {
                s.set({ calendarLinked: false });
                s.showToast('연동을 껐어요. 앱에 넣어둔 일정도 함께 지워졌어요');
              } else {
                calendar.request(
                  () => s.set({ calendarLinked: true }),
                  () => go('/event/new'),
                );
              }
            }}
          />
        </View>
        <LinkRow
          title="날씨 지역"
          sub={s.region}
          onPress={() => {
            setRegionKey((k) => k + 1);
            setSheet('region');
          }}
          divider
        />
      </ListCard>

      <ListCard className="mt-6">
        <LinkRow title="설정" sub="동의 · 권한 · 화면 · 계정" onPress={() => go('/my/settings')} />
      </ListCard>

      {calendar.sheet}
      <NameSheet key={`name-${nameKey}`} visible={sheet === 'name'} name={myName} onClose={close} />
      <RegionSheet key={`region-${regionKey}`} visible={sheet === 'region'} onClose={close} />
    </Screen>
  );
}
