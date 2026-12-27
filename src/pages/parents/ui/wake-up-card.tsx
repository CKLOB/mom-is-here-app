import { useState } from 'react';
import { View } from 'react-native';

import {
  useAcceptWakeUp,
  useDeclineWakeUp,
  useWakeUpProposal,
  type WakeUpProposal,
} from '@/entities/ai-chat';
import type { AlarmVoice } from '@/entities/ai-voice';
import { useStore } from '@/entities/demo';
import {
  alarmSupported,
  askAlarmPermission,
  deviceCapabilities,
  refreshAlarmReady,
  reminderSupported,
  runDeviceAction,
  setReminder,
} from '@/features/phone-agent';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { Cta, Icon, MiniBtn, Pill, Sheet, Skeleton, Text } from '@/shared/ui';

import { messages } from './messages';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

const kstTime = (iso: string) =>
  new Date(Date.parse(iso) + KST_OFFSET_MS).toISOString().slice(11, 16);

export function WakeUpCard({ id, voice }: { id: number; voice?: AlarmVoice }) {
  const t = useT(messages);
  const query = useWakeUpProposal(id);
  const accept = useAcceptWakeUp();
  const decline = useDeclineWakeUp();
  const showToast = useStore((s) => s.showToast);
  const [picking, setPicking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const p = query.data;
  const busy = accept.isPending || decline.isPending;

  const onError = (e: Error) => showToast(e instanceof ApiError ? e.message : t.actionFailed);

  const yes = async (time?: string) => {
    if (busy) return;
    if (!(await refreshAlarmReady()) && (await askAlarmPermission()) !== 'granted')
      return setBlocked(true);
    setBlocked(false);
    accept.mutate(
      { id, time, deviceCapabilities: await deviceCapabilities() },
      {
        onSuccess: (action) =>
          action.status === 'WAITING_DEVICE' && action.device
            ? void runDeviceAction(action, { voice })
            : showToast(action.text),
        onError,
      },
    );
  };

  const remind = async (at: number) => {
    const result = await setReminder(at, t.wakeReminderPush);
    if (result === 'SCHEDULED') return showToast(t.wakeReminded);
    showToast(result === 'NO_PERMISSION' ? t.wakeReminderPermission : t.actionFailed);
  };

  if (query.isPending) return <Skeleton variant="list" />;
  if (!p)
    return (
      <View className="rounded-card bg-card px-5 py-4">
        <Text variant="sub" tone="text2">
          {query.error instanceof ApiError && query.error.status === 404
            ? t.wakeGone
            : t.loadFailed}
        </Text>
      </View>
    );

  return (
    <View className="rounded-card bg-card px-5 py-4">
      <View className="flex-row items-start gap-2">
        <Icon name="clock" size={18} className="text-text-3" />
        <Text className="flex-1">{p.text}</Text>
      </View>
      {p.status === 'ACCEPTED' && !!p.action && (
        <Text variant="sub" tone="text2" className="mt-2 pl-[26px]">
          {p.action.text}
        </Text>
      )}
      {(p.status === 'DECLINED' || p.status === 'EXPIRED') && (
        <Text variant="sub" tone="text3" className="mt-2 pl-[26px]">
          {p.status === 'DECLINED' ? t.wakeDeclined : t.wakeExpired}
        </Text>
      )}
      {p.status === 'OPEN' && !alarmSupported() && (
        <Text variant="sub" tone="text2" className="mt-2 pl-[26px]">
          {reminderSupported() ? t.wakeReminderOnly : t.wakeUnsupported}
        </Text>
      )}
      {p.status === 'OPEN' && reminderSupported() && (
        <View className="mt-4 flex-row flex-wrap gap-2">
          <MiniBtn icon="clock" active onPress={() => void remind(Date.parse(p.wakeAt))}>
            {t.wakeRemind(kstTime(p.wakeAt))}
          </MiniBtn>
          <MiniBtn onPress={() => !busy && decline.mutate(id, { onError })}>{t.wakeNo}</MiniBtn>
        </View>
      )}
      {p.status === 'OPEN' && alarmSupported() && (
        <>
          {blocked && (
            <Text variant="sub" tone="text2" className="mt-2 pl-[26px]">
              {t.wakeNeedPermission}
            </Text>
          )}
          <View className="mt-4 flex-row flex-wrap gap-2">
            <MiniBtn icon="checkThick" active onPress={() => void yes()}>
              {t.wakeYes}
            </MiniBtn>
            <MiniBtn icon="clock" onPress={() => !busy && setPicking(true)}>
              {t.wakeChange}
            </MiniBtn>
            <MiniBtn onPress={() => !busy && decline.mutate(id, { onError })}>{t.wakeNo}</MiniBtn>
          </View>
        </>
      )}
      <Sheet visible={picking} onClose={() => setPicking(false)}>
        {picking && (
          <TimePicker
            proposal={p}
            onPick={(time) => {
              setPicking(false);
              void yes(time);
            }}
          />
        )}
      </Sheet>
    </View>
  );
}

function TimePicker({
  proposal,
  onPick,
}: {
  proposal: WakeUpProposal;
  onPick: (time: string) => void;
}) {
  const t = useT(messages);
  const event = kstTime(proposal.eventStartAt);
  const [time, setTime] = useState(kstTime(proposal.wakeAt));
  const [h, m] = time.split(':');
  const hours = Array.from({ length: Number(event.slice(0, 2)) + 1 }, (_, i) =>
    String(i).padStart(2, '0'),
  );
  return (
    <>
      <Text variant="head">{t.wakePickTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.wakePickSub(proposal.eventTitle, event)}
      </Text>
      <Text variant="meta" tone="text3" className="mt-4">
        {t.wakeHour}
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {hours.map((x) => (
          <Pill key={x} on={h === x} onPress={() => setTime(`${x}:${m}`)}>
            {x}
          </Pill>
        ))}
      </View>
      <Text variant="meta" tone="text3" className="mt-5">
        {t.wakeMinute}
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {MINUTES.map((x) => (
          <Pill key={x} on={m === x} onPress={() => setTime(`${h}:${x}`)}>
            {x}
          </Pill>
        ))}
      </View>
      <Cta className="mt-6" disabled={time >= event} onPress={() => onPick(time)}>
        {t.wakeSet(time)}
      </Cta>
    </>
  );
}
