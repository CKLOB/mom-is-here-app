import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore, type CheckInCycle, type CheckInSlot } from '@/entities/demo';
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
              change({ enabled: !checkIn.enabled });
              showToast(checkIn.enabled ? t.turnedOff : t.turnedOn);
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
          items={CYCLES.map((k) => [k, t.cycles[k]] as const)}
          value={checkIn.cycle}
          onChange={(v) => checkIn.enabled && change({ cycle: v })}
        />
        <Text variant="meta" tone="text3" className="px-5 pt-2">
          {t.when}
        </Text>
        <Chips
          items={SLOTS.map((k) => [k, t.slots[k]] as const)}
          value={checkIn.slot}
          onChange={(v) => checkIn.enabled && change({ slot: v })}
        />
        <Text variant="meta" tone="text3" className="mx-5 mt-1">
          {t.quietNote}
        </Text>
      </View>

      <Note>{t.note}</Note>
    </Screen>
  );
}
