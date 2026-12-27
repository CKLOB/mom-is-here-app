import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { synthesizeAlarmSpeech, type AlarmVoice } from '@/entities/ai-voice';
import { fetchVoiceStatus } from '@/entities/voice-clone';
import { ApiError } from '@/shared/api';
import {
  clearAlarmSound,
  clearAlarmSounds,
  readAlarms,
  scheduleAlarm,
  type NativeAlarm,
  type ScheduleAlarmInput,
} from '@/shared/lib/alarm-native';

import { isStaleClone, isUnusedClone, type ClonedAlarm } from '../lib/cloned-alarm';

export const SNOOZE_MINUTES = 5;

type Saved = { cloned: Record<string, ClonedAlarm> };

const useSaved = create<Saved>()(
  persist((): Saved => ({ cloned: {} }), {
    name: 'alarm-voices',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

const savedReady = () =>
  new Promise<void>((resolve) => {
    if (useSaved.persist.hasHydrated()) return resolve();
    const off = useSaved.persist.onFinishHydration(() => {
      off();
      resolve();
    });
  });

const remember = (id: string, clone: ClonedAlarm) =>
  useSaved.setState((s) => ({ cloned: { ...s.cloned, [id]: clone } }));

export const forgetAlarmVoice = (id: string) =>
  useSaved.setState((s) => {
    const { [id]: _gone, ...cloned } = s.cloned;
    return { cloned };
  });

let session = 0;
let checking = false;

const defaultSound = async (a: NativeAlarm) => {
  await scheduleAlarm({ id: a.id, at: a.at, title: a.title, snoozeMinutes: SNOOZE_MINUTES });
  await clearAlarmSound(a.id);
};

const dropVoice = async (id: string) => {
  const alarm = (await readAlarms())?.find((a) => a.id === id);
  if (alarm) await defaultSound(alarm);
  else await clearAlarmSound(id);
  forgetAlarmVoice(id);
};

export async function addAlarmVoice(
  input: ScheduleAlarmInput,
  actionId: number,
  voice: AlarmVoice = {},
) {
  const started = session;
  await savedReady();
  const file = new File(Paths.cache, `alarm-voice-${actionId}.mp3`);
  try {
    const speech = await synthesizeAlarmSpeech(actionId, voice);
    const alarm = (await readAlarms())?.find((a) => a.id === input.id);
    if (session !== started || alarm?.at !== input.at) return;
    const ownerId = speech.source === 'CLONED' ? voice.voiceOwnerId : undefined;
    if (speech.source === 'CLONED' && ownerId == null) return;
    if (ownerId != null)
      remember(input.id, { ownerId, createdAt: null, savedAt: Date.now(), at: input.at });
    if (file.exists) file.delete();
    file.create();
    await file.write(new Uint8Array(speech.audio));
    const result =
      session === started ? await scheduleAlarm({ ...input, soundPath: file.uri }) : 'FAILED';
    if (session !== started) return void (await clearAlarmSounds());
    if (result !== 'SCHEDULED') return forgetAlarmVoice(input.id);
    if (ownerId != null) await checkAlarmVoice(input.id);
  } catch {
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {}
  }
}

async function checkAlarmVoice(id: string) {
  const clone = useSaved.getState().cloned[id];
  if (!clone) return;
  try {
    const status = await fetchVoiceStatus(clone.ownerId);
    if (isStaleClone(clone, status)) await dropVoice(id);
    else if (!clone.createdAt && useSaved.getState().cloned[id])
      remember(id, { ...clone, createdAt: status.createdAt });
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) await dropVoice(id);
  }
}

export async function checkAlarmVoices() {
  if (checking) return;
  checking = true;
  try {
    await savedReady();
    const alarms = await readAlarms();
    if (!alarms) return;
    const alive = new Set(alarms.map((a) => a.id));
    for (const [id, clone] of Object.entries(useSaved.getState().cloned)) {
      if (!alive.has(id) && isUnusedClone(clone)) await dropVoice(id);
      else await checkAlarmVoice(id);
    }
  } finally {
    checking = false;
  }
}

export async function clearAlarmVoices() {
  session += 1;
  await savedReady();
  const voiced = ((await readAlarms()) ?? []).filter((a) => a.voice);
  for (const a of voiced) await defaultSound(a);
  await clearAlarmSounds();
  useSaved.setState({ cloned: {} });
}
