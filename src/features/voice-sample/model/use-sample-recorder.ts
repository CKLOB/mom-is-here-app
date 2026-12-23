import { File, Paths } from 'expo-file-system';
import { useEffect, useRef } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { tr } from '@/shared/lib/i18n';
import { floatToPcm16, pcm16ToWav } from '@/shared/lib/wav';

import { messages } from './messages';

const SAMPLE_RATE = 16000;
export const SAMPLE_TYPE = 'audio/wav';

export const requestMicPermission = async () =>
  (await AudioManager.requestRecordingPermissions()) === 'Granted';

export class MicDenied extends Error {
  constructor() {
    super(tr(messages).micDenied);
  }
}

export function useSampleRecorder() {
  const recorder = useRef<AudioRecorder | null>(null);
  const current = useRef<Int16Array[]>([]);
  const lines = useRef<Int16Array[][]>([]);

  const start = async () => {
    if (recorder.current) return;
    const permission = await AudioManager.requestRecordingPermissions();
    if (permission !== 'Granted') throw new MicDenied();
    AudioManager.setSystemOptions({
      ios: { category: 'playAndRecord', mode: 'default', options: ['defaultToSpeaker'] },
    });
    await AudioManager.setAudioSessionActivity(true);
    current.current = [];
    const r = new AudioRecorder();
    r.onAudioReady(
      { sampleRate: SAMPLE_RATE, bufferLength: SAMPLE_RATE / 10, channelCount: 1 },
      ({ buffer }) => {
        current.current.push(
          floatToPcm16(buffer.getChannelData(0), buffer.sampleRate, SAMPLE_RATE),
        );
      },
    );
    const result = await r.start();
    if (result.status === 'error') throw new Error(result.message);
    if (recorder.current) return void r.stop();
    recorder.current = r;
  };

  const stop = (line: number): number => {
    recorder.current?.stop();
    recorder.current = null;
    const seconds = current.current.reduce((n, c) => n + c.length, 0) / SAMPLE_RATE;
    lines.current[line] = current.current;
    current.current = [];
    return seconds;
  };

  const drop = (line: number) => {
    lines.current[line] = [];
  };

  const total = () => lines.current.flat().reduce((n, c) => n + c.length, 0) / SAMPLE_RATE;

  const build = async (): Promise<string> => {
    const file = new File(Paths.cache, 'voice-sample.wav');
    if (file.exists) file.delete();
    file.create();
    file.write(pcm16ToWav(lines.current.flat(), SAMPLE_RATE));
    await AudioManager.setAudioSessionActivity(false).catch(() => {});
    return file.uri;
  };

  const reset = () => {
    recorder.current?.stop();
    recorder.current = null;
    current.current = [];
    lines.current = [];
    try {
      const file = new File(Paths.cache, 'voice-sample.wav');
      if (file.exists) file.delete();
    } catch {}
  };

  useEffect(
    () => () => {
      recorder.current?.stop();
      recorder.current = null;
      AudioManager.setAudioSessionActivity(false).catch(() => {});
    },
    [],
  );

  return { start, stop, drop, total, build, reset };
}
