import { File, Paths } from 'expo-file-system';
import { useEffect, useRef } from 'react';
import { AudioManager, AudioRecorder } from 'react-native-audio-api';

import { floatToPcm16, pcm16ToWav } from '@/shared/lib/wav';

/** 질문 녹음: 16kHz 16-bit 모노 WAV. 서버가 허용하는 형식이다 */
const SAMPLE_RATE = 16000;
export const VOICE_TYPE = 'audio/wav';
/** 서버 상한(10MB)에 닿기 전에 끊는다. 16kHz 모노 WAV로 약 4분 */
const MAX_SECONDS = 240;
/** 이보다 짧으면 말하지 않은 것으로 보고 서버에 보내지 않는다 */
const MIN_SECONDS = 0.4;

/** 안내 시트에서 "계속하기"를 누른 자리에서 휴대폰 마이크 권한 창을 띄운다. 허용했으면 true */
export const requestMicPermission = async () =>
  (await AudioManager.requestRecordingPermissions()) === 'Granted';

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
    // 두 번 눌러도 녹음기는 하나만 만든다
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
    // 권한 요청을 기다리는 사이 다른 시작이 끝났으면 이 녹음기는 버린다
    if (recorder.current) return void r.stop();
    recorder.current = r;
  };

  /** 녹음을 멈추고 파일 주소를 돌려준다. 너무 짧아 말을 못 들었으면 null */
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

  /** 녹음을 버린다 */
  const cancel = () => {
    recorder.current?.stop();
    recorder.current = null;
    chunks.current = [];
  };

  // 녹음 중에 화면을 떠나도 마이크가 켜져 있지 않게 한다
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
