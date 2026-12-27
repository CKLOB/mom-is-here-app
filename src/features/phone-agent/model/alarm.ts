import { create } from 'zustand';

import type { AlarmVoice } from '@/entities/ai-voice';
import {
  alarmSupported,
  cancelAlarm as cancelNativeAlarm,
  getAlarmPermission,
  listAlarms,
  requestAlarmPermission,
  scheduleAlarm,
  type NativeAlarm,
  type ScheduleAlarmInput,
} from '@/shared/lib/alarm-native';

import { addAlarmVoice, forgetAlarmVoice, SNOOZE_MINUTES } from './alarm-voice';
import type { CancelAlarmCommand, SetAlarmCommand } from './commands';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const alarmIdOf = (actionId: number) => `a${actionId}`;

const kst = (at: number) => new Date(at + KST_OFFSET_MS).toISOString();

export type SetAlarmResult = 'SCHEDULED' | 'NO_PERMISSION' | 'FAILED';

export async function setAlarm(
  cmd: SetAlarmCommand,
  actionId: number,
  defaultTitle: string,
  voice?: AlarmVoice,
): Promise<SetAlarmResult> {
  if (!alarmSupported() || cmd.at <= Date.now()) return 'FAILED';
  const permission = await getAlarmPermission();
  if (permission !== 'granted' && (await askAlarmPermission()) !== 'granted')
    return 'NO_PERMISSION';
  const input: ScheduleAlarmInput = {
    id: alarmIdOf(actionId),
    at: cmd.at,
    title: cmd.label ?? defaultTitle,
    snoozeMinutes: SNOOZE_MINUTES,
  };
  const result = await scheduleAlarm(input);
  if (result === 'SCHEDULED') void addAlarmVoice(input, actionId, voice);
  return result === 'UNSUPPORTED' ? 'FAILED' : result;
}

export async function cancelAlarm(id: string) {
  const done = await cancelNativeAlarm(id);
  if (done) forgetAlarmVoice(id);
  return done;
}

export type CancelAlarmResult = 'CANCELLED' | 'NOT_FOUND' | 'MANY' | 'FAILED';

const matches = (cmd: CancelAlarmCommand) => (a: NativeAlarm) => {
  if (cmd.alarmActionId != null) return a.id === alarmIdOf(cmd.alarmActionId);
  const at = kst(a.at);
  return (
    (!cmd.date || at.slice(0, 10) === cmd.date) && (!cmd.time || at.slice(11, 16) === cmd.time)
  );
};

export async function removeAlarms(cmd: CancelAlarmCommand): Promise<CancelAlarmResult> {
  const found = (await listAlarms()).filter(matches(cmd));
  if (!found.length) return 'NOT_FOUND';
  if (found.length > 1 && !cmd.all) return 'MANY';
  const done = await Promise.all(found.map((a) => cancelAlarm(a.id)));
  return done.every(Boolean) ? 'CANCELLED' : 'FAILED';
}

export const useAlarmReady = create<{ ready: boolean }>(() => ({ ready: false }));

export const alarmGranted = async () =>
  alarmSupported() && (await getAlarmPermission()) === 'granted';

export async function refreshAlarmReady() {
  const ready = await alarmGranted();
  useAlarmReady.setState({ ready });
  return ready;
}

export async function askAlarmPermission() {
  if (!alarmSupported()) return 'denied' as const;
  await requestAlarmPermission();
  return (await refreshAlarmReady()) ? ('granted' as const) : ('denied' as const);
}

export { alarmSupported, listAlarms };
