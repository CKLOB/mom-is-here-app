import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type Native = {
  getVoipToken(): string | null;
  takePending(): { action: 'answer' | 'decline'; checkInCallId: number }[];
  endCall(checkInCallId: number): void;
  isWaitingForAudio(checkInCallId: number): boolean;
  addListener(
    name: 'onVoipToken' | 'onAnswer' | 'onDecline' | 'onEnd' | 'onAudioActivated',
    cb: (e: { token?: string; checkInCallId?: number }) => void,
  ): { remove: () => void };
};

export const checkInCallNative: Native | null =
  Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('CheckInCall') : null;

export const checkInCallSupported = Platform.OS !== 'ios' || checkInCallNative !== null;

export const waitForCallAudio = (checkInCallId: number, timeoutMs = 5000) =>
  new Promise<void>((resolve) => {
    const native = checkInCallNative;
    if (!native) return resolve();
    const done = () => {
      clearTimeout(timer);
      sub.remove();
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    const sub = native.addListener('onAudioActivated', done);
    if (!native.isWaitingForAudio(checkInCallId)) done();
  });
