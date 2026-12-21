import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** iOS 전화 수신 화면(CallKit·PushKit) 네이티브 모듈 (modules/check-in-call). 이 빌드에 없으면 null */
type Native = {
  getVoipToken(): string | null;
  /** JS가 준비되기 전에 눌린 받기·거절 */
  takePending(): { action: 'answer' | 'decline'; checkInCallId: number }[];
  endCall(checkInCallId: number): void;
  addListener(
    name: 'onVoipToken' | 'onAnswer' | 'onDecline' | 'onEnd',
    cb: (e: { token?: string; checkInCallId?: number }) => void,
  ): { remove: () => void };
};

export const checkInCallNative: Native | null =
  Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('CheckInCall') : null;
