import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useChatAction, type ChatAction, type ChatActionCommand } from '@/entities/ai-chat';
import type { AlarmVoice } from '@/entities/ai-voice';
import { useStore } from '@/entities/demo';
import { resolveDeepLink } from '@/entities/notification';
import {
  alarmSupported,
  refreshAlarmReady,
  reminderSupported,
  runDeviceAction,
  useAlarmReady,
  useDeviceRan,
} from '@/features/phone-agent';
import { useT } from '@/shared/lib/i18n';
import { Icon, MiniBtn, Text } from '@/shared/ui';

import { messages } from './messages';

const CHANGES = /^(UPDATE|POSTPONE|COMPLETE|CHECK)_/;

function RunHere({ action, voice }: { action: ChatAction; voice?: AlarmVoice }) {
  const t = useT(messages);
  const ran = useDeviceRan(action.actionId);
  if (ran || action.status !== 'WAITING_DEVICE' || !action.device) return null;
  return (
    <View className="mt-2.5 flex-row pl-[22px]">
      <MiniBtn active onPress={() => void runDeviceAction(action, { voice })}>
        {t.actionOnPhone}
      </MiniBtn>
    </View>
  );
}

export function ChatActions({ actions, voice }: { actions: ChatAction[]; voice?: AlarmVoice }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const run = useChatAction();
  const alarmReady = useAlarmReady((s) => s.ready);
  const alarmRefused = actions.some((a) => a.kind === 'SET_ALARM' && a.status === 'NOT_ALLOWED');

  useEffect(() => {
    if (alarmRefused) void refreshAlarmReady();
  }, [alarmRefused]);

  const press = (actionId: number, command: ChatActionCommand) => {
    if (run.isPending) return;
    run.mutate(
      { actionId, command },
      {
        onSuccess: (result) => {
          showToast(result.text);
          if (result.status === 'WAITING_DEVICE') void runDeviceAction(result, { voice });
        },
        onError: () => showToast(t.actionFailed),
      },
    );
  };

  return (
    <View className="mt-2 gap-1.5">
      {actions.map((a, i) => {
        const done = a.status === 'DONE';
        const id = a.actionId;
        const confirm = a.status === 'NEEDS_CONFIRM' && id != null;
        const undo = a.undoable === true && id != null;
        const remove = a.kind.startsWith('DELETE') || a.kind === 'CANCEL_ALARM';
        const deepLink = a.deepLink;
        const remind = a.kind === 'SET_ALARM' && a.status === 'NOT_ALLOWED' && reminderSupported();
        const allowAlarm =
          a.kind === 'SET_ALARM' && a.status === 'NOT_ALLOWED' && alarmSupported() && !alarmReady;
        return (
          <View key={`${a.kind}${i}`} className="rounded-card bg-card px-4 py-3">
            <View className="flex-row items-start gap-1.5">
              <Icon
                name={done ? 'checkThick' : confirm ? 'triangleExclamationFill' : 'flag'}
                size={16}
                className={done ? 'text-accent' : 'text-text-3'}
              />
              <Text variant="sub" tone={done ? 'text1' : 'text2'} className="flex-1">
                {a.text}
              </Text>
            </View>
            {!!a.candidates?.length && (
              <Text variant="meta" tone="text3" className="mt-1 pl-[22px]">
                {a.candidates.join(' · ')}
              </Text>
            )}
            <RunHere action={a} voice={voice} />
            {(deepLink || allowAlarm || remind) && (
              <View className="mt-2.5 flex-row gap-2 pl-[22px]">
                {deepLink && (
                  <MiniBtn active onPress={() => router.push(resolveDeepLink(deepLink) as Href)}>
                    {t.actionOpenSetting}
                  </MiniBtn>
                )}
                {allowAlarm && (
                  <MiniBtn icon="clock" active onPress={() => router.push('/my/alarms')}>
                    {t.actionAllowAlarm}
                  </MiniBtn>
                )}
                {remind && (
                  <MiniBtn icon="clock" active onPress={() => router.push('/my/alarms')}>
                    {t.actionRemind}
                  </MiniBtn>
                )}
              </View>
            )}
            {(confirm || undo) && (
              <View className="mt-2.5 flex-row gap-2 pl-[22px]">
                {confirm && (
                  <MiniBtn
                    icon={remove ? 'trash' : 'checkThick'}
                    active
                    onPress={() => press(id, 'confirm')}>
                    {remove
                      ? t.actionDelete
                      : CHANGES.test(a.kind)
                        ? t.actionApply
                        : t.actionProceed}
                  </MiniBtn>
                )}
                {confirm && <MiniBtn onPress={() => press(id, 'cancel')}>{t.actionCancel}</MiniBtn>}
                {undo && (
                  <MiniBtn icon="history" onPress={() => press(id, 'undo')}>
                    {t.actionUndo}
                  </MiniBtn>
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
