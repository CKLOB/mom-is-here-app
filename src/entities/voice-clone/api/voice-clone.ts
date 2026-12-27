import { Platform } from 'react-native';

import { filePart } from '@/shared/lib/file-part';
import { request } from '@/shared/api';

export type MyVoice = { registered: boolean; createdAt: string | null };

export type RegisterVoiceBody = {
  sampleUri: string;
  sampleType: string;
  reauthProvider: 'GOOGLE' | 'KAKAO' | 'APPLE';
  reauthIdToken: string;
  birthDate: string;
  selfVoiceConfirmed: boolean;
};

export const fetchMyVoice = () => request<MyVoice>('/v1/ai-voice/clones/me');

export type VoiceStatus = { usable: boolean; createdAt: string | null };

export const fetchVoiceStatus = (ownerId: number) =>
  request<VoiceStatus>(`/v1/ai-voice/clones/${ownerId}`);

export const deleteMyVoice = () => request<void>('/v1/ai-voice/clones/me', { method: 'DELETE' });

export async function registerMyVoice(b: RegisterVoiceBody) {
  const form = new FormData();
  const name = `sample.${b.sampleType.split('/')[1] ?? 'wav'}`;
  if (Platform.OS === 'web') {
    form.append('sample', await (await fetch(b.sampleUri)).blob(), name);
  } else {
    form.append('sample', filePart(b.sampleUri, name, b.sampleType));
  }
  form.append('reauthProvider', b.reauthProvider);
  form.append('reauthIdToken', b.reauthIdToken);
  form.append('birthDate', b.birthDate);
  form.append('selfVoiceConfirmed', String(b.selfVoiceConfirmed));
  return request<MyVoice>('/v1/ai-voice/clones/me', { method: 'POST', body: form });
}
