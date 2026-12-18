import { File, Paths } from 'expo-file-system';
import { useRef } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { floatToPcm16, pcm16ToWav } from '@/shared/lib/wav';

/** 목소리 샘플 녹음 형식: 16kHz 16-bit 모노 WAV. 3분이어도 6MB 안팎이라 10MB 상한 안이다 */
const SAMPLE_RATE = 16000;
export const SAMPLE_TYPE = 'audio/wav';

export class MicDenied extends Error {
  constructor() {
    super('마이크 권한이 필요해요.');
  }
}

/**
 * 문장마다 녹음하고, 끝나면 한 개의 WAV 파일로 합친다.
 * 다시 녹음하면 그 문장만 바꾼다.
 */
export function useSampleRecorder() {
  const recorder = useRef<AudioRecorder | null>(null);
  const current = useRef<Int16Array[]>([]);
  const lines = useRef<Int16Array[][]>([]);

  /** 녹음을 시작한다. 마이크 권한이 없으면 MicDenied */
  const start = async () => {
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
    recorder.current = r;
  };

  /** 녹음을 멈추고 line번째 문장으로 남긴다 */
  const stop = (line: number) => {
    recorder.current?.stop();
    recorder.current = null;
    lines.current[line] = current.current;
    current.current = [];
  };

  /** 문장별 녹음을 한 WAV 파일로 합쳐 주소를 돌려준다 */
  const build = async (): Promise<string> => {
    const file = new File(Paths.cache, 'voice-sample.wav');
    if (file.exists) file.delete();
    file.create();
    file.write(pcm16ToWav(lines.current.flat(), SAMPLE_RATE));
    await AudioManager.setAudioSessionActivity(false).catch(() => {});
    return file.uri;
  };

  /** 녹음을 버리고 파일도 지운다 */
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

  return { start, stop, build, reset };
}
