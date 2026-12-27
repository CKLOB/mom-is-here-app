import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { useAppStore, useStore } from '@/entities/demo';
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
import { alarmSupported, askAlarmPermission } from '@/features/phone-agent';
import { requestPushPermission } from '@/features/push-token';
import { tr, useT } from '@/shared/lib/i18n';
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
  TimeSheet,
  Toggle,
} from '@/shared/ui';

import { messages } from './messages';

const LEVELS = [1, 2, 3] as const;

type QuietKey = 'quietFrom' | 'quietTo';

const untilLabel = (d: Date, now = new Date()) => {
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return d.toDateString() === now.toDateString() ? hm : tr(messages).tomorrow(hm);
};

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function NagSettingsPage() {
  const t = useT(messages);
  const s = useAppStore();
  const push = usePermission('push');
  const { data: server } = useNotificationSetting();
  const update = useUpdateNotificationSetting();
  const level = server ? intensityToLevel(server.intensity) : s.nagLevel;
  const quietVal: Record<QuietKey, string> = {
    quietFrom: toHM(server?.quietHoursStart) ?? s.quietFrom,
    quietTo: toHM(server?.quietHoursEnd) ?? s.quietTo,
  };
  const enabled = server?.enabled ?? true;
  const careOn = server?.careEnabled ?? true;
  const familyOn = server?.familyEnabled ?? true;
  const eventOn = server?.eventReminderEnabled ?? true;
  const wakeUpOn = server?.wakeUpProposalEnabled ?? false;
  const showWakeUp = server?.wakeUpProposalEnabled !== undefined && alarmSupported();
  const snoozed = snoozedUntil(server);
  const save = (patch: {
    enabled?: boolean;
    level?: 1 | 2 | 3;
    from?: string;
    to?: string;
    care?: boolean;
    family?: boolean;
    event?: boolean;
    wakeUp?: boolean;
  }) => {
    const next = {
      enabled: patch.enabled ?? enabled,
      intensity: levelToIntensity(patch.level ?? level),
      quietHoursStart: patch.from ?? quietVal.quietFrom,
      quietHoursEnd: patch.to ?? quietVal.quietTo,
      ...(patch.care !== undefined && { careEnabled: patch.care }),
      ...(patch.family !== undefined && { familyEnabled: patch.family }),
      ...(patch.event !== undefined && { eventReminderEnabled: patch.event }),
      ...(patch.wakeUp !== undefined && { wakeUpProposalEnabled: patch.wakeUp }),
    };
    update.mutate(next, { onError: () => s.showToast(t.saveFailed) });
  };
  const toggleWakeUp = async () => {
    if (!wakeUpOn) await askAlarmPermission();
    save({ wakeUp: !wakeUpOn });
  };
  const [quiet, setQuiet] = useState<QuietKey | null>(null);
  const [quietLast, setQuietLast] = useState<QuietKey>('quietFrom');
  const [quietKey, setQuietKey] = useState(0);
  const sample = (t.levels[level - 1] ?? t.levels[1])[1];
  const openQuiet = (k: QuietKey) => {
    setQuietLast(k);
    setQuietKey((n) => n + 1);
    setQuiet(k);
  };

  const timeBtn = (k: QuietKey) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t[k]}
      onPress={() => openQuiet(k)}
      className="h-9 justify-center rounded-inset bg-fill px-2 active:opacity-70">
      <Text variant="sub">{quietVal[k]}</Text>
    </Pressable>
  );

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />}>
      {s.perms.push !== 'granted' && (
        <View className="mb-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">{s.perms.push === 'denied' ? t.pushDenied : t.pushNotYet}</Text>
            <Text variant="sub" tone="text2">
              {t.pushOffSub}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              push.request(async () => {
                await requestPushPermission();
                const on = useStore.getState().perms.push === 'granted';
                s.showToast(on ? t.pushOn : t.pushTurnOn);
              })
            }
            className="h-9 shrink-0 justify-center rounded-chip bg-accent-soft px-3.5 active:opacity-70">
            <Text variant="sub" weight="semibold" tone="accentInk">
              {t.turnOn}
            </Text>
          </Pressable>
        </View>
      )}
      <ListCard className="mb-3">
        <View className="flex-row items-center gap-3 px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">{t.receive}</Text>
            <Text variant="sub" tone="text2">
              {!enabled ? t.allOff : snoozed ? t.snoozed(untilLabel(snoozed)) : t.allOn}
            </Text>
          </View>
          <Toggle label={t.receive} on={enabled} onChange={() => save({ enabled: !enabled })} />
        </View>
        <Row
          title={t.phoneSettings}
          sub={t.phoneSettingsSub}
          right={<Icon name="chevronRight" size={20} className="text-text-off" />}
          onPress={() => Linking.openSettings().catch(() => s.showToast(t.openSettingsFailed))}
          divider
        />
      </ListCard>
      {enabled && (
        <ListCard className="mb-3">
          <View className="flex-row items-center gap-3 px-5 py-4">
            <View className="min-w-0 flex-1">
              <Text weight="medium">{t.care}</Text>
              <Text variant="sub" tone="text2">
                {careOn ? t.careOn : t.kindOff}
              </Text>
            </View>
            <Toggle label={t.care} on={careOn} onChange={() => save({ care: !careOn })} />
          </View>
          {careOn && (
            // ds-ok: 리스트 행 구분선
            <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
              <View className="min-w-0 flex-1">
                <Text weight="medium">{t.eventReminder}</Text>
                <Text variant="sub" tone="text2">
                  {eventOn ? t.eventReminderOn : t.eventReminderOff}
                </Text>
              </View>
              <Toggle
                label={t.eventReminder}
                on={eventOn}
                onChange={() => save({ event: !eventOn })}
              />
            </View>
          )}
          {showWakeUp && (
            // ds-ok: 리스트 행 구분선
            <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
              <View className="min-w-0 flex-1">
                <Text weight="medium">{t.wakeUp}</Text>
                <Text variant="sub" tone="text2">
                  {wakeUpOn ? t.wakeUpOn : t.wakeUpOff}
                </Text>
              </View>
              <Toggle label={t.wakeUp} on={wakeUpOn} onChange={() => void toggleWakeUp()} />
            </View>
          )}
          {/* ds-ok: 리스트 행 구분선 */}
          <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
            <View className="min-w-0 flex-1">
              <Text weight="medium">{t.family}</Text>
              <Text variant="sub" tone="text2">
                {familyOn ? t.familyOn : t.kindOff}
              </Text>
            </View>
            <Toggle label={t.family} on={familyOn} onChange={() => save({ family: !familyOn })} />
          </View>
        </ListCard>
      )}
      <View className="rounded-card bg-card pb-5">
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          {t.intensity}
        </Text>
        <Chips
          wrap
          items={LEVELS.map((l) => [String(l), t.levels[l - 1][0]] as const)}
          value={String(level)}
          onChange={(v) => {
            const n = Number(v) as 1 | 2 | 3;
            s.set({ nagLevel: n });
            save({ level: n });
          }}
        />
        <View className="mx-5 flex-row items-start gap-3 rounded-inset bg-inset p-4">
          <Avatar name="엄빠" ai size={28} />
          <Text className="flex-1">{sample}</Text>
        </View>
        <Text variant="meta" tone="text3" className="mx-5 mt-3">
          {t.noBlame}
        </Text>
      </View>
      <View className="mt-3">
        <Banner
          icon="bellFill"
          title={t.previewTitle}
          sub={t.previewSub}
          onPress={() => router.push('/my/push')}
        />
      </View>

      <SectionTitle>{t.countSection}</SectionTitle>
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <View className="min-w-0 flex-1">
            <Text weight="medium">{t.dailyMax}</Text>
            <Text variant="sub" tone="text2">
              {t.dailyMaxSub}
            </Text>
          </View>
          <Text weight="semibold">{t.times(dailyLimit(levelToIntensity(level)))}</Text>
        </View>
        {/* ds-ok: 리스트 행 구분선 */}
        <View className="flex-row items-center gap-2 border-t border-divider px-5 py-4">
          <Text weight="medium" className="flex-1">
            {t.quiet}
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
        title={t[quietLast]}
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
