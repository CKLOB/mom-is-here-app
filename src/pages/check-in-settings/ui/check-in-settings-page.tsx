import { router } from 'expo-router';
import { Platform, View } from 'react-native';

import { useCheckInSetting, useUpdateCheckInSetting } from '@/entities/check-in-call';
import { useStore, type CheckInCycle, type CheckInSlot } from '@/entities/demo';
import { requestCallMic } from '@/features/ai-call';
import { usePermission } from '@/features/permission';
import { requestPushPermission } from '@/features/push-token';
import { useT } from '@/shared/lib/i18n';
import { AppBar, Avatar, Chips, ListCard, Note, Screen, Text, Toggle } from '@/shared/ui';

import { messages } from './messages';

const CYCLES: readonly CheckInCycle[] = ['daily', 'every2', 'weekly'];
const SLOTS: readonly CheckInSlot[] = ['morning', 'afternoon', 'evening'];

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

export function CheckInSettingsPage() {
  const t = useT(messages);
  const checkIn = useStore((s) => s.checkIn);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const change = (patch: Partial<typeof checkIn>) => set({ checkIn: { ...checkIn, ...patch } });
  const server = useCheckInSetting().data;
  const save = useUpdateCheckInSetting();
  const push = usePermission('push');

  // 서버에 저장된 뒤에만 바꾸고 알린다. 실패하면 그대로 둔다
  const saveEnabled = (enabled: boolean) => {
    if (!server) return showToast(t.saveFailed);
    save.mutate(
      { ...server, enabled },
      {
        onSuccess: () => {
          change({ enabled });
          showToast(enabled ? t.turnedOn : t.turnedOff);
        },
        onError: () => showToast(t.saveFailed),
      },
    );
  };
  // 알림을 받을 수 없으면 전화가 와도 모른다. 켤 때 알림 권한부터 확인한다
  const turnOn = () =>
    push.request(
      async () => {
        await requestPushPermission();
        if (useStore.getState().perms.push !== 'granted') return showToast(t.needPush);
        if (Platform.OS === 'ios' && !(await requestCallMic())) return showToast(t.needMic);
        saveEnabled(true);
      },
      () => showToast(t.needPush),
    );

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />} contentClassName="gap-3">
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <Avatar name="엄마" ai size={36} />
          <View className="min-w-0 flex-1">
            <Text weight="medium">{t.momCalls}</Text>
            <Text variant="sub" tone="text2">
              {t.momCallsSub}
            </Text>
          </View>
          <Toggle
            label={t.title}
            on={checkIn.enabled}
            onChange={() => {
              if (save.isPending) return;
              if (checkIn.enabled) saveEnabled(false);
              else turnOn();
            }}
          />
        </View>
      </ListCard>

      <View
        className={
          checkIn.enabled ? 'rounded-card bg-card pb-5' : 'rounded-card bg-card pb-5 opacity-50'
        }>
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          {t.howOften}
        </Text>
        <Chips
          wrap
          items={CYCLES.map((k) => [k, t.cycles[k]] as const)}
          value={checkIn.cycle}
          onChange={(v) => checkIn.enabled && change({ cycle: v })}
        />
        <Text variant="meta" tone="text3" className="px-5 pt-2">
          {t.when}
        </Text>
        <Chips
          wrap
          items={SLOTS.map((k) => [k, t.slots[k]] as const)}
          value={checkIn.slot}
          onChange={(v) => checkIn.enabled && change({ slot: v })}
        />
        <Text variant="meta" tone="text3" className="mx-5 mt-1">
          {t.quietNote}
        </Text>
      </View>

      <Note>{t.note}</Note>
      {push.sheet}
    </Screen>
  );
}
