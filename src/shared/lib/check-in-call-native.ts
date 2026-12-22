import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type Native = {
  getVoipToken(): string | null;
  takePending(): { action: 'answer' | 'decline'; checkInCallId: number }[];
  endCall(checkInCallId: number): void;
  addListener(
    name: 'onVoipToken' | 'onAnswer' | 'onDecline' | 'onEnd',
    cb: (e: { token?: string; checkInCallId?: number }) => void,
  ): { remove: () => void };
};

export const checkInCallNative: Native | null =
  Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('CheckInCall') : null;

export const checkInCallSupported = Platform.OS !== 'ios' || checkInCallNative !== null;
