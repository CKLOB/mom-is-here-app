import { View } from 'react-native';

import { useChatAction, type ChatAction, type ChatActionCommand } from '@/entities/ai-chat';
import { useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { Icon, MiniBtn, Text } from '@/shared/ui';

import { parseAlarmCommand, parseDeviceCommand } from '@/features/phone-agent';

import { AlarmAction } from './alarm-action';
import { DeviceAction } from './device-action';
import { messages } from './messages';

export function ChatActions({
  actions,
  createdAt,
}: {
  actions: ChatAction[];
  createdAt?: string | null;
}) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const run = useChatAction();

  const press = (actionId: number, command: ChatActionCommand) => {
    if (run.isPending) return;
    run.mutate(
      { actionId, command },
      {
        onSuccess: (result) => showToast(result.text),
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
        const remove = a.kind.startsWith('DELETE');
        const waiting = a.status === 'WAITING_DEVICE';
        const alarm = waiting ? parseAlarmCommand(a.device) : null;
        const device = waiting && !alarm ? parseDeviceCommand(a.device) : null;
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
            {alarm && <AlarmAction command={alarm} actionId={id} createdAt={createdAt} />}
            {device && <DeviceAction command={device} actionId={id} />}
            {(confirm || undo) && (
              <View className="mt-2.5 flex-row gap-2 pl-[22px]">
                {confirm && (
                  <MiniBtn
                    icon={remove ? 'trash' : 'checkThick'}
                    active
                    onPress={() => press(id, 'confirm')}>
                    {remove ? t.actionDelete : t.actionApply}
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
