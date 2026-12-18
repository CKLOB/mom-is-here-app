import { File, Paths } from 'expo-file-system';
import { useRef } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { floatToPcm16, pcm16ToWav } from '@/shared/lib/wav';

/** 질문 녹음: 16kHz 16-bit 모노 WAV. 서버가 허용하는 형식이다 */
const SAMPLE_RATE = 16000;
export const VOICE_TYPE = 'audio/wav';
/** 서버 상한(10MB)에 닿기 전에 끊는다. 16kHz 모노 WAV로 약 4분 */
const MAX_SECONDS = 240;

export class VoiceMicDenied extends Error {
  constructor() {
    super('마이크 권한이 필요해요.');
  }
}

/** 말한 것을 한 개의 WAV 파일로 녹음한다 */
export function useVoiceInput() {
  const recorder = useRef<AudioRecorder | null>(null);
  const chunks = useRef<Int16Array[]>([]);
  const samples = useRef(0);

  const start = async () => {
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
    recorder.current = r;
  };

  /** 녹음을 멈추고 파일 주소를 돌려준다 */
  const stop = async (): Promise<string> => {
    recorder.current?.stop();
    recorder.current = null;
    await AudioManager.setAudioSessionActivity(false).catch(() => {});
    const file = new File(Paths.cache, 'voice-question.wav');
    if (file.exists) file.delete();
    file.create();
    file.write(pcm16ToWav(chunks.current, SAMPLE_RATE));
    chunks.current = [];
    return file.uri;
  };

  /** 녹음을 버린다 */
  const cancel = () => {
    recorder.current?.stop();
    recorder.current = null;
    chunks.current = [];
  };

  return { start, stop, cancel };
}
