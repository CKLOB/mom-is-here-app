import { Directory, File, Paths } from 'expo-file-system';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import {
  alarmSupported,
  cancelAlarm,
  getAlarmPermission,
  listAlarms,
  requestAlarmPermission,
  scheduleAlarm,
  type AlarmPermission,
} from '@/shared/lib/alarm-native';

export type SetAlarmCommand = {
  kind: 'SET_ALARM';
  at: number;
  label: string | null;
  alarmId: string | null;
  soundUrl: string | null;
  snoozeMinutes: number;
  expiresAt: number | null;
};

export type CancelAlarmCommand = {
  kind: 'CANCEL_ALARM';
  alarmId: string | null;
  at: number | null;
  expiresAt: number | null;
};

export type AlarmCommand = SetAlarmCommand | CancelAlarmCommand;

export type AlarmRunResult =
  | 'SCHEDULED'
  | 'CANCELLED'
  | 'NOT_FOUND'
  | 'PAST'
  | 'EXPIRED'
  | 'NO_PERMISSION'
  | 'UNSUPPORTED'
  | 'FAILED';

const COMMAND_TTL_MS = 2 * 60 * 1000;
const SAME_TIME_MS = 60 * 1000;
const DEFAULT_SNOOZE = 5;

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

const time = (v: unknown) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = text(v);
  if (!s) return null;
  const n = Date.parse(s);
  return Number.isNaN(n) ? null : n;
};

const idOf = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : text(v));

export function parseAlarmCommand(raw: unknown): AlarmCommand | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const d = raw as Record<string, unknown>;
  const expiresAt = time(d.expiresAt);
  const alarmId = idOf(d.alarmId) ?? idOf(d.id);
  if (d.kind === 'SET_ALARM') {
    const at = time(d.at) ?? time(d.time) ?? time(d.dateTime) ?? time(d.alarmAt);
    if (at == null) return null;
    const snooze = typeof d.snoozeMinutes === 'number' ? d.snoozeMinutes : DEFAULT_SNOOZE;
    return {
      kind: 'SET_ALARM',
      at,
      label: text(d.label) ?? text(d.title),
      alarmId,
      soundUrl: text(d.soundUrl) ?? text(d.voiceUrl),
      snoozeMinutes: Math.min(60, Math.max(1, Math.round(snooze))),
      expiresAt,
    };
  }
  if (d.kind === 'CANCEL_ALARM') {
    return {
      kind: 'CANCEL_ALARM',
      alarmId,
      at: time(d.at) ?? time(d.time) ?? time(d.dateTime) ?? time(d.alarmAt),
      expiresAt,
    };
  }
  return null;
}

export const isAlarmExpired = (cmd: AlarmCommand, createdAt?: string | null, now = Date.now()) => {
  if (cmd.expiresAt != null) return now > cmd.expiresAt;
  const sent = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isNaN(sent) ? false : now > sent + COMMAND_TTL_MS;
};

const nativeId = (cmd: SetAlarmCommand, actionId?: number | null) =>
  cmd.alarmId ? `s${cmd.alarmId}` : actionId != null ? `a${actionId}` : `t${cmd.at}`;

const safeName = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '_');

async function downloadSound(url: string, id: string): Promise<string | null> {
  try {
    const dir = new Directory(Paths.document, 'alarm-sounds');
    if (!dir.exists) dir.create({ intermediates: true });
    const file = new File(dir, `${safeName(id)}.audio`);
    if (file.exists) file.delete();
    const saved = await File.downloadFileAsync(url, file);
    return saved.uri;
  } catch {
    return null;
  }
}

async function findAlarmId(cmd: CancelAlarmCommand) {
  const all = await listAlarms();
  if (cmd.alarmId) {
    const exact = all.find((a) => a.id === `s${cmd.alarmId}` || a.id === cmd.alarmId);
    if (exact) return exact.id;
  }
  if (cmd.at != null) {
    const target = cmd.at;
    const near = all.find((a) => Math.abs(a.at - target) < SAME_TIME_MS);
    if (near) return near.id;
  }
  return null;
}

export async function runAlarmCommand(
  cmd: AlarmCommand,
  opts: { actionId?: number | null; createdAt?: string | null; defaultTitle: string },
): Promise<AlarmRunResult> {
  if (!alarmSupported()) return 'UNSUPPORTED';
  if (isAlarmExpired(cmd, opts.createdAt)) return 'EXPIRED';
  if (cmd.kind === 'CANCEL_ALARM') {
    const id = await findAlarmId(cmd);
    if (!id) return 'NOT_FOUND';
    return (await cancelAlarm(id)) ? 'CANCELLED' : 'FAILED';
  }
  if (cmd.at <= Date.now()) return 'PAST';
  if ((await getAlarmPermission()) !== 'granted') return 'NO_PERMISSION';
  const id = nativeId(cmd, opts.actionId);
  const soundPath = cmd.soundUrl ? await downloadSound(cmd.soundUrl, id) : null;
  const result = await scheduleAlarm({
    id,
    at: cmd.at,
    title: cmd.label ?? opts.defaultTitle,
    snoozeMinutes: cmd.snoozeMinutes,
    soundPath,
  });
  if (result === 'SCHEDULED') useAlarmReady.setState({ ready: true });
  return result;
}

export const useAlarmReady = create<{ ready: boolean; permission: AlarmPermission }>(() => ({
  ready: false,
  permission: 'undetermined',
}));

export async function refreshAlarmReady() {
  const supported = alarmSupported();
  const permission = supported ? await getAlarmPermission() : 'denied';
  useAlarmReady.setState({ ready: supported && permission === 'granted', permission });
  return permission;
}

export async function askAlarmPermission() {
  if (!alarmSupported()) return 'denied' as const;
  await requestAlarmPermission();
  return refreshAlarmReady();
}

export function useAlarmReadyWatcher() {
  useEffect(() => {
    void refreshAlarmReady();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshAlarmReady();
    });
    return () => sub.remove();
  }, []);
}

export { alarmSupported, cancelAlarm, listAlarms };
