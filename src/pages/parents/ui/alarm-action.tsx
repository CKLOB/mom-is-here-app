import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import {
  alarmTimeLabel,
  alreadyRan,
  askAlarmPermission,
  markRan,
  runAlarmCommand,
  type AlarmCommand,
  type AlarmRunResult,
} from '@/features/phone-agent';
import { useT } from '@/shared/lib/i18n';
import { Icon, MiniBtn, Text } from '@/shared/ui';

import { alarmMessages } from './alarm-messages';

const results = new Map<number, AlarmRunResult>();

export function AlarmAction({
  command,
  actionId,
  createdAt,
}: {
  command: AlarmCommand;
  actionId?: number | null;
  createdAt?: string | null;
}) {
  const t = useT(alarmMessages);
  const [result, setResult] = useState<AlarmRunResult | null>(() =>
    actionId != null ? (results.get(actionId) ?? null) : null,
  );
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const run = async () => {
    setBusy(true);
    try {
      const r = await runAlarmCommand(command, {
        actionId,
        createdAt,
        defaultTitle: t.defaultTitle,
      });
      if (r === 'SCHEDULED' || r === 'CANCELLED') markRan(actionId);
      if (actionId != null) results.set(actionId, r);
      setResult(r);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (started.current || result || alreadyRan(actionId)) return;
    started.current = true;
    void run();
  });

  const allow = async () => {
    if (busy) return;
    if ((await askAlarmPermission()) === 'granted') void run();
  };

  const when = command.kind === 'SET_ALARM' ? alarmTimeLabel(command.at) : '';
  const line: Record<AlarmRunResult, string> = {
    SCHEDULED: t.scheduled(when),
    CANCELLED: t.cancelled,
    NOT_FOUND: t.notFound,
    PAST: t.past,
    EXPIRED: t.expired,
    NO_PERMISSION: t.noPermission,
    UNSUPPORTED: t.unsupported,
    FAILED: t.failed,
  };
  const ok = result === 'SCHEDULED' || result === 'CANCELLED';
  const message = result
    ? line[result]
    : command.kind === 'SET_ALARM'
      ? t.setting(when)
      : t.cancelling;

  if (!result && !busy && alreadyRan(actionId)) return null;

  return (
    <View className="mt-2.5 gap-2 pl-[22px]">
      <View className="flex-row items-start gap-1.5">
        <Icon name="clock" size={16} className={ok ? 'text-accent' : 'text-text-3'} />
        <Text variant="meta" tone={ok ? 'text1' : 'text2'} className="flex-1">
          {message}
        </Text>
      </View>
      {(result === 'NO_PERMISSION' || ok) && (
        <View className="flex-row gap-2">
          {result === 'NO_PERMISSION' && (
            <MiniBtn icon="bell" active onPress={() => void allow()}>
              {t.allow}
            </MiniBtn>
          )}
          <MiniBtn icon="clock" onPress={() => router.push('/my/alarms')}>
            {t.list}
          </MiniBtn>
        </View>
      )}
    </View>
  );
}
