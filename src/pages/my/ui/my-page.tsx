import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { usePersonas } from '@/entities/ai-persona';
import { useRegionLabel, useAppStore, useStyles } from '@/entities/demo';
import { useMyProfile } from '@/entities/member';
import { dailyLimit, useNotificationSetting } from '@/entities/notification';
import { usePermission } from '@/features/permission';
import { alarmSupported, reminderSupported } from '@/features/phone-agent';
import { checkInCallSupported } from '@/shared/lib/check-in-call-native';
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';
import { NameSheet } from './name-sheet';
import { RegionSheet } from './region-sheet';

type SheetKind = 'region' | 'name';

export function MyPage() {
  const s = useAppStore();
  const t = useT(messages);
  const styles = useStyles();
  const regionLabel = useRegionLabel();
  const notif = useNotificationSetting().data;
  const nagSub = !notif
    ? t.nagDefault
    : notif.enabled
      ? t.nagLimit(dailyLimit(notif.intensity))
      : t.off;
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [regionKey, setRegionKey] = useState(0);
  const [nameKey, setNameKey] = useState(0);
  const profile = useMyProfile().data;
  const personas = usePersonas();
  const myName = profile?.displayName ?? t.myAccount;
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
            {t.title}
          </Text>
        </View>
      }>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.editName}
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
            {regionLabel(s.region)}
          </Text>
        </View>
        {!!profile && <Icon name="chevronRight" size={20} className="text-text-off" />}
      </Pressable>

      <SectionTitle>{t.styleSection}</SectionTitle>
      <View className="rounded-card bg-card pb-5">
        <Chips
          wrap
          items={styles.map((x) => [x.id, x.name] as const)}
          value={s.style}
          onChange={s.setStyle}
        />
        <View className="mx-5 flex-row items-start gap-3 rounded-inset bg-inset p-4">
          <Avatar name={t.momDad} ai size={28} />
          <Text className="flex-1">{styles.find((x) => x.id === s.style)?.sample}</Text>
        </View>
      </View>

      <SectionTitle>{t.careSection}</SectionTitle>
      <ListCard>
        <LinkRow title={t.nag} sub={nagSub} onPress={() => go('/my/nag')} />
        <LinkRow
          title={t.myAiFamily}
          sub={personas.data ? t.personaCount(personas.data.length) : undefined}
          onPress={() => go('/my/personas')}
          divider
        />
        <LinkRow
          title={t.aiMemory}
          sub={t.aiMemorySub}
          onPress={() => go('/my/ai-memory')}
          divider
        />
        {checkInCallSupported && (
          <LinkRow
            title={t.checkIn}
            sub={s.checkIn.enabled ? t.on : t.offShort}
            onPress={() => go('/my/check-in')}
            divider
          />
        )}
        {alarmSupported() && (
          <LinkRow title={t.alarms} sub={t.alarmsSub} onPress={() => go('/my/alarms')} divider />
        )}
        {reminderSupported() && (
          <LinkRow
            title={t.reminders}
            sub={t.remindersSub}
            onPress={() => go('/my/alarms')}
            divider
          />
        )}
        <LinkRow
          title={t.phoneAgent}
          sub={t.phoneAgentSub}
          onPress={() => go('/my/phone-agent')}
          divider
        />
        <LinkRow
          title={t.patterns}
          sub={t.patternsSub}
          onPress={() => go('/my/patterns')}
          divider
        />
        {/* ds-ok: 리스트 행 구분선 */}
        <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
          <Text weight="medium" className="flex-1">
            {t.calendar}
          </Text>
          <Toggle
            label={t.calendar}
            on={s.calendarLinked}
            onChange={() => {
              if (s.calendarLinked) {
                Alert.alert(t.calendarOffTitle, t.calendarOffBody, [
                  { text: t.cancel, style: 'cancel' },
                  {
                    text: t.calendarOffConfirm,
                    style: 'destructive',
                    onPress: () => {
                      s.set({ calendarLinked: false });
                      s.showToast(t.calendarOff);
                    },
                  },
                ]);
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
          title={t.weatherRegion}
          sub={regionLabel(s.region)}
          onPress={() => {
            setRegionKey((k) => k + 1);
            setSheet('region');
          }}
          divider
        />
      </ListCard>

      <ListCard className="mt-6">
        <LinkRow title={t.settings} sub={t.settingsSub} onPress={() => go('/my/settings')} />
      </ListCard>

      {calendar.sheet}
      <NameSheet key={`name-${nameKey}`} visible={sheet === 'name'} name={myName} onClose={close} />
      <RegionSheet key={`region-${regionKey}`} visible={sheet === 'region'} onClose={close} />
    </Screen>
  );
}
