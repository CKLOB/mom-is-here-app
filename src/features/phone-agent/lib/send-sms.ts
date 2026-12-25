import { requireOptionalNativeModule } from 'expo';
import * as SMS from 'expo-sms';
import { PermissionsAndroid, Platform } from 'react-native';

export type SmsResult = 'SENT' | 'CANCELLED' | 'UNKNOWN' | 'NO_SIM' | 'FAILED';

type Native = {
  isGranted(): boolean;
  send(number: string, body: string): Promise<SmsResult>;
};

const native: Native | null =
  Platform.OS === 'android' && process.env.EXPO_PUBLIC_DEMO_BUILD === '1'
    ? requireOptionalNativeModule<Native>('DirectSms')
    : null;

export const sendsDirectly = () => {
  try {
    return native?.isGranted() ?? false;
  } catch {
    return false;
  }
};

export async function requestDirectSms() {
  if (!native) return;
  await PermissionsAndroid.request('android.permission.SEND_SMS').catch(() => {});
}

export async function sendSms(number: string, body: string): Promise<SmsResult> {
  if (native && sendsDirectly()) {
    try {
      return await native.send(number, body);
    } catch {
      return 'UNKNOWN';
    }
  }
  try {
    if (!(await SMS.isAvailableAsync())) return 'FAILED';
    const { result } = await SMS.sendSMSAsync([number], body);
    return result === 'sent' ? 'SENT' : result === 'cancelled' ? 'CANCELLED' : 'UNKNOWN';
  } catch {
    return 'FAILED';
  }
}
