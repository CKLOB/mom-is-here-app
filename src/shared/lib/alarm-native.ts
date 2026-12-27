import { requireOptionalNativeModule } from 'expo';

import { defineMessages, tr } from './i18n';

const labels = defineMessages({
  ko: { stop: '끄기', snooze: (n: number) => `${n}분 뒤 다시` },
  en: { stop: 'Stop', snooze: (n: number) => `Snooze ${n} min` },
  ja: { stop: '止める', snooze: (n: number) => `${n}分後にもう一度` },
});

export type AlarmPermission = 'granted' | 'denied' | 'undetermined';

export type NativeAlarm = { id: string; at: number; title: string; voice?: boolean };

export type ScheduleAlarmInput = {
  id: string;
  at: number;
  title: string;
  snoozeMinutes: number;
  soundPath?: string | null;
};

export type ScheduleAlarmResult = 'SCHEDULED' | 'NO_PERMISSION' | 'UNSUPPORTED' | 'FAILED';

type Native = {
  isSupported(): boolean;
  getPermission(): Promise<AlarmPermission>;
  requestPermission(): Promise<AlarmPermission>;
  schedule(input: ScheduleAlarmInput & { stopLabel: string; snoozeLabel: string }): Promise<void>;
  cancel(id: string): Promise<void>;
  list(): Promise<NativeAlarm[]>;
  clearSound?(id: string): Promise<void>;
  clearSounds?(): Promise<void>;
};

const native = requireOptionalNativeModule<Native>('Alarm');

export const alarmSupported = () => {
  try {
    return native?.isSupported() ?? false;
  } catch {
    return false;
  }
};

export async function getAlarmPermission(): Promise<AlarmPermission> {
  if (!native || !alarmSupported()) return 'denied';
  try {
    return await native.getPermission();
  } catch {
    return 'denied';
  }
}

export async function requestAlarmPermission(): Promise<AlarmPermission> {
  if (!native || !alarmSupported()) return 'denied';
  try {
    return await native.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function scheduleAlarm(input: ScheduleAlarmInput): Promise<ScheduleAlarmResult> {
  if (!native || !alarmSupported()) return 'UNSUPPORTED';
  try {
    const t = tr(labels);
    await native.schedule({
      ...input,
      stopLabel: t.stop,
      snoozeLabel: t.snooze(input.snoozeMinutes),
    });
    return 'SCHEDULED';
  } catch (e) {
    const code = (e as { code?: string } | null)?.code;
    return code === 'NO_PERMISSION' || code === 'ERR_NO_PERMISSION' ? 'NO_PERMISSION' : 'FAILED';
  }
}

export async function cancelAlarm(id: string): Promise<boolean> {
  if (!native) return false;
  try {
    await native.cancel(id);
    return true;
  } catch {
    return false;
  }
}

export async function clearAlarmSound(id: string): Promise<void> {
  try {
    await native?.clearSound?.(id);
  } catch {}
}

export async function clearAlarmSounds(): Promise<void> {
  try {
    await native?.clearSounds?.();
  } catch {}
}

export const listAlarms = async () => (await readAlarms()) ?? [];

export async function readAlarms(): Promise<NativeAlarm[] | null> {
  if (!native) return null;
  try {
    const all = await native.list();
    return [...all].sort((a, b) => a.at - b.at);
  } catch {
    return null;
  }
}
