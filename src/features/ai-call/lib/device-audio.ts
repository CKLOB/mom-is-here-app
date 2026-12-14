import {
  AudioContext,
  AudioManager,
  AudioRecorder,
  type AudioBufferQueueSourceNode,
} from 'react-native-audio-api';

import type { AudioPort } from '../model/call-session';
import { SAMPLE_RATE } from '../model/protocol';
import { floatToPcm16, pcm16ToFloat } from './pcm';

/** 마이크 프레임 길이 (100ms). 규약 20~100ms, 최대 16000바이트 */
const MIC_FRAME_SAMPLES = SAMPLE_RATE / 10;

export class MicPermissionError extends Error {
  constructor() {
    super('마이크 권한이 필요해요.');
  }
}

export type DeviceAudio = AudioPort & {
  /** 권한 확인 → 음성 통화 모드 → 마이크 캡처와 재생 시작 */
  start(): Promise<void>;
  stop(): Promise<void>;
};

/**
 * 마이크 캡처(PCM16 16kHz 모노)와 AI 음성 재생을 맡는다.
 * 음성 통화 모드(iOS voiceChat / Android inCommunication)로 OS 반향 제거를 켠다.
 */
export function createDeviceAudio(onMicFrame: (frame: ArrayBuffer) => void): DeviceAudio {
  let context: AudioContext | null = null;
  let queue: AudioBufferQueueSourceNode | null = null;
  let queueStarted = false;
  let recorder: AudioRecorder | null = null;

  const newQueue = () => {
    queue = context!.createBufferQueueSource();
    queue.connect(context!.destination);
    queueStarted = false;
  };

  return {
    async start() {
      const permission = await AudioManager.requestRecordingPermissions();
      if (permission !== 'Granted') throw new MicPermissionError();

      AudioManager.setSystemOptions({
        ios: {
          category: 'playAndRecord',
          mode: 'voiceChat',
          options: ['defaultToSpeaker', 'allowBluetoothHFP'],
        },
        android: { mode: 'inCommunication', communicationDevice: 'speaker' },
      });
      await AudioManager.setAudioSessionActivity(true);

      context = new AudioContext({ sampleRate: SAMPLE_RATE });
      newQueue();

      recorder = new AudioRecorder();
      recorder.onAudioReady(
        { sampleRate: SAMPLE_RATE, bufferLength: MIC_FRAME_SAMPLES, channelCount: 1 },
        ({ buffer }) => onMicFrame(floatToPcm16(buffer.getChannelData(0), buffer.sampleRate)),
      );
      const result = await recorder.start();
      if (result.status === 'error') throw new Error(result.message);
    },

    play(frame) {
      if (!context || !queue) return;
      const samples = pcm16ToFloat(frame);
      if (samples.length === 0) return;
      const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
      buffer.copyToChannel(samples, 0);
      queue.enqueueBuffer(buffer);
      if (!queueStarted) {
        queue.start();
        queueStarted = true;
      }
    },

    clear() {
      if (!queue) return;
      // 재생 중인 소스를 멈추고 새 큐로 갈아 끼워 남은 버퍼를 확실히 비운다
      queue.clearBuffers();
      queue.stop();
      newQueue();
    },

    async stop() {
      recorder?.clearOnAudioReady();
      await recorder?.stop();
      recorder = null;
      queue?.stop();
      queue = null;
      await context?.close();
      context = null;
      await AudioManager.setAudioSessionActivity(false);
    },
  };
}
