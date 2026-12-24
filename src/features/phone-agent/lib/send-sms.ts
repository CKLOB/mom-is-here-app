import * as SMS from 'expo-sms';

export type SmsResult = 'SENT' | 'CANCELLED' | 'OPENED' | 'NO_SMS' | 'FAILED';

export async function composeSms(number: string, body: string): Promise<SmsResult> {
  try {
    if (!(await SMS.isAvailableAsync())) return 'NO_SMS';
    const { result } = await SMS.sendSMSAsync([number], body);
    return result === 'sent' ? 'SENT' : result === 'cancelled' ? 'CANCELLED' : 'OPENED';
  } catch {
    return 'FAILED';
  }
}
