import {
  AudioContext,
  AudioManager,
  AudioRecorder,
  type AudioBufferQueueSourceNode,
} from 'react-native-audio-api';
import { Platform } from 'react-native';

import type { AudioPort } from '../model/call-session';
import { SAMPLE_RATE } from '../model/protocol';
import { floatToPcm16, pcm16ToFloat } from './pcm';

const MIC_FRAME_SAMPLES = SAMPLE_RATE / 10;

export class MicPermissionError extends Error {
  constructor() {
    super('마이크 권한이 필요해요.');
  }
}

export type DeviceAudio = AudioPort & {
  start(): Promise<void>;
  stop(): Promise<void>;
  setSpeaker(on: boolean): Promise<void>;
};

const applyRoute = (speaker: boolean) =>
  AudioManager.setSystemOptions({
    ios: {
      category: 'playAndRecord',
      mode: 'voiceChat',
      options: speaker ? ['defaultToSpeaker', 'allowBluetoothHFP'] : ['allowBluetoothHFP'],
    },
    android: { mode: 'inCommunication', communicationDevice: speaker ? 'speaker' : 'earpiece' },
  });

export const requestCallMic = async () =>
  (await AudioManager.requestRecordingPermissions()) === 'Granted';

export function createDeviceAudio(
  onMicFrame: (frame: ArrayBuffer) => void,
  speakerOn = true,
  waitForSession?: () => Promise<void>,
): DeviceAudio {
  let speaker = speakerOn;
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
      if (!(await requestCallMic())) throw new MicPermissionError();

      applyRoute(speaker);
      await waitForSession?.();
      await AudioManager.setAudioSessionActivity(true);

      context = new AudioContext({
        sampleRate: SAMPLE_RATE,
        androidOutputProfile: 'voiceCommunication',
      });
      newQueue();

      recorder = new AudioRecorder({
        iosVoiceProcessing: true,
        androidInputPreset: 'voiceCommunication',
      });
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
      queue.clearBuffers();
      queue.stop();
      newQueue();
    },

    async setSpeaker(on) {
      speaker = on;
      applyRoute(on);
      if (Platform.OS === 'android' && context)
        await AudioManager.setCommunicationDevice(on ? 'speaker' : 'earpiece');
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
