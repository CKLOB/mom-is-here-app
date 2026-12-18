import { Platform } from 'react-native';

import { request } from '@/shared/api';

export type MyVoice = { registered: boolean; createdAt: string | null };

export type RegisterVoiceBody = {
  /** 녹음한 샘플 파일 (10MB 이하, wav·mp3·m4a 등) */
  sampleUri: string;
  sampleType: string;
  /** 가입한 공급자로 방금 다시 로그인해 받은 ID 토큰 (5분 안) */
  reauthProvider: 'GOOGLE' | 'KAKAO' | 'APPLE';
  reauthIdToken: string;
  /** YYYY-MM-DD. 만 19세 이상 확인용이며 서버가 저장하지 않는다 */
  birthDate: string;
  selfVoiceConfirmed: boolean;
};

export const fetchMyVoice = () => request<MyVoice>('/v1/ai-voice/clones/me');

export const deleteMyVoice = () => request<void>('/v1/ai-voice/clones/me', { method: 'DELETE' });

/** 내 음색 등록. 토큰은 주소가 아니라 multipart 필드로 보낸다 */
export async function registerMyVoice(b: RegisterVoiceBody) {
  const form = new FormData();
  const name = `sample.${b.sampleType.split('/')[1] ?? 'wav'}`;
  if (Platform.OS === 'web') {
    form.append('sample', await (await fetch(b.sampleUri)).blob(), name);
  } else {
    // RN의 FormData는 { uri, name, type }으로 파일을 보낸다
    form.append('sample', { uri: b.sampleUri, name, type: b.sampleType } as unknown as Blob);
  }
  form.append('reauthProvider', b.reauthProvider);
  form.append('reauthIdToken', b.reauthIdToken);
  form.append('birthDate', b.birthDate);
  form.append('selfVoiceConfirmed', String(b.selfVoiceConfirmed));
  return request<MyVoice>('/v1/ai-voice/clones/me', { method: 'POST', body: form });
}
