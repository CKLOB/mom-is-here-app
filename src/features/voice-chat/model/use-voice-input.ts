import { File, Paths } from 'expo-file-system';
import { useEffect, useRef } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { tr } from '@/shared/lib/i18n';
import { floatToPcm16, pcm16ToWav } from '@/shared/lib/wav';

import { messages } from './messages';

const SAMPLE_RATE = 16000;
export const VOICE_TYPE = 'audio/wav';
const MAX_SECONDS = 240;
const MIN_SECONDS = 0.4;

export const requestMicPermission = async () =>
  (await AudioManager.requestRecordingPermissions()) === 'Granted';

export const hasMicPermission = async () =>
  (await AudioManager.checkRecordingPermissions().catch(() => null)) === 'Granted';

export class VoiceMicDenied extends Error {
  constructor() {
    super(tr(messages).micDenied);
  }
}

export function useVoiceInput() {
  const recorder = useRef<AudioRecorder | null>(null);
  const chunks = useRef<Int16Array[]>([]);
  const samples = useRef(0);

  const start = async () => {
    if (recorder.current) return;
    const permission = await AudioManager.requestRecordingPermissions();
    if (permission !== 'Granted') throw new VoiceMicDenied();
    AudioManager.setSystemOptions({
      ios: { category: 'playAndRecord', mode: 'default', options: ['defaultToSpeaker'] },
    });
    await AudioManager.setAudioSessionActivity(true);
    chunks.current = [];
    samples.current = 0;
    const r = new AudioRecorder();
    r.onAudioReady(
      { sampleRate: SAMPLE_RATE, bufferLength: SAMPLE_RATE / 10, channelCount: 1 },
      ({ buffer }) => {
        if (samples.current >= MAX_SECONDS * SAMPLE_RATE) return;
        const pcm = floatToPcm16(buffer.getChannelData(0), buffer.sampleRate, SAMPLE_RATE);
        chunks.current.push(pcm);
        samples.current += pcm.length;
      },
    );
    const result = await r.start();
    if (result.status === 'error') throw new Error(result.message);
    if (recorder.current) return void r.stop();
    recorder.current = r;
  };

  const stop = async (): Promise<string | null> => {
    recorder.current?.stop();
    recorder.current = null;
    await AudioManager.setAudioSessionActivity(false).catch(() => {});
    if (samples.current < MIN_SECONDS * SAMPLE_RATE) {
      chunks.current = [];
      return null;
    }
    const file = new File(Paths.cache, 'voice-question.wav');
    if (file.exists) file.delete();
    file.create();
    file.write(pcm16ToWav(chunks.current, SAMPLE_RATE));
    chunks.current = [];
    return file.uri;
  };

  const cancel = () => {
    recorder.current?.stop();
    recorder.current = null;
    chunks.current = [];
  };

  useEffect(
    () => () => {
      recorder.current?.stop();
      recorder.current = null;
      AudioManager.setAudioSessionActivity(false).catch(() => {});
    },
    [],
  );

  return { start, stop, cancel };
}
