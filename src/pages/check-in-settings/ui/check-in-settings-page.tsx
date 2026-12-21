import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore, type CheckInCycle, type CheckInSlot } from '@/entities/demo';
import { AppBar, Avatar, Chips, ListCard, Note, Screen, Text, Toggle } from '@/shared/ui';

const CYCLES = [
  ['daily', '매일'],
  ['every2', '이틀에 한 번'],
  ['weekly', '일주일에 한 번'],
] as const satisfies readonly (readonly [CheckInCycle, string])[];
const SLOTS = [
  ['morning', '아침 (9~12시)'],
  ['afternoon', '오후 (14~17시)'],
  ['evening', '저녁 (18~21시)'],
] as const satisfies readonly (readonly [CheckInSlot, string])[];

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

/** 엄마가 가끔 먼저 안부 전화를 거는 기능의 설정 */
export function CheckInSettingsPage() {
  const checkIn = useStore((s) => s.checkIn);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const change = (patch: Partial<typeof checkIn>) => set({ checkIn: { ...checkIn, ...patch } });

  return (
    <Screen header={<AppBar title="엄마 안부 전화" onBack={back} />} contentClassName="gap-3">
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <Avatar name="엄마" ai size={36} />
          <View className="min-w-0 flex-1">
            <Text weight="medium">엄마가 먼저 전화해요</Text>
            <Text variant="sub" tone="text2">
              정한 시간대에 안부를 물어보러 전화가 와요
            </Text>
          </View>
          <Toggle
            label="엄마 안부 전화"
            on={checkIn.enabled}
            onChange={() => {
              change({ enabled: !checkIn.enabled });
              showToast(checkIn.enabled ? '안부 전화를 껐어요' : '안부 전화를 켰어요');
            }}
          />
        </View>
      </ListCard>

      <View
        className={
          checkIn.enabled ? 'rounded-card bg-card pb-5' : 'rounded-card bg-card pb-5 opacity-50'
        }>
        <Text variant="meta" tone="text3" className="px-5 pt-5">
          얼마나 자주
        </Text>
        <Chips
          items={CYCLES}
          value={checkIn.cycle}
          onChange={(v) => checkIn.enabled && change({ cycle: v })}
        />
        <Text variant="meta" tone="text3" className="px-5 pt-2">
          언제쯤
        </Text>
        <Chips
          items={SLOTS}
          value={checkIn.slot}
          onChange={(v) => checkIn.enabled && change({ slot: v })}
        />
        <Text variant="meta" tone="text3" className="mx-5 mt-1">
          조용한 시간과 ‘오늘 그만’으로 쉬는 동안에는 전화하지 않아요.
        </Text>
      </View>

      <Note>
        안부 전화는 준비 중이에요. 지금 고른 설정은 기기에 저장되고, 전화가 시작되면 그대로 써요.
      </Note>
    </Screen>
  );
}
