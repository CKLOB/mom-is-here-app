import { Platform } from 'react-native';

import { apiUrl, request } from '@/shared/api';

/** 말투 프리셋. 서버 AiStyle과 같은 값 */
export type PersonaTone = 'GENTLE' | 'METICULOUS' | 'CHEERFUL' | 'PRACTICAL';

/** 사용자가 정한 AI 엄마(아빠·할머니 등). 회원당 5개까지 */
export type AiPersona = {
  id: number;
  name: string;
  relationLabel: string;
  traits: string | null;
  tonePreset: PersonaTone | null;
  hasPhoto: boolean;
  createdAt: string;
  updatedAt: string;
};

/** 서버 제한 */
export const PERSONA_LIMIT = 5;
export const NAME_MAX = 20;
export const RELATION_MAX = 10;
export const TRAITS_MAX = 500;
/** 사진은 JPEG·PNG·WEBP, 2MB 이하 */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export type PersonaBody = {
  name: string;
  relationLabel: string;
  /** 수정할 때 빈 문자열을 보내면 특징을 지운다. 생략하면 그대로 둔다 */
  traits?: string;
  tonePreset?: PersonaTone;
};

/** 기기에서 고른 사진 (expo-image-picker asset) */
export type PersonaPhotoFile = { uri: string; name?: string | null; mimeType?: string | null };

export const fetchPersonas = () => request<AiPersona[]>('/v1/ai-personas');

export const createPersona = (body: PersonaBody) =>
  request<AiPersona>('/v1/ai-personas', { method: 'POST', body });

export const updatePersona = (id: number, body: Partial<PersonaBody>) =>
  request<AiPersona>(`/v1/ai-personas/${id}`, { method: 'PATCH', body });

export const deletePersona = (id: number) =>
  request<void>(`/v1/ai-personas/${id}`, { method: 'DELETE' });

/** 사진 등록·교체 (multipart `photo`) */
export async function uploadPersonaPhoto(id: number, file: PersonaPhotoFile) {
  const type = file.mimeType ?? 'image/jpeg';
  const name = file.name ?? `photo.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('photo', await (await fetch(file.uri)).blob(), name);
  } else {
    // RN의 FormData는 { uri, name, type }으로 파일을 보낸다
    form.append('photo', { uri: file.uri, name, type } as unknown as Blob);
  }
  return request<AiPersona>(`/v1/ai-personas/${id}/photo`, { method: 'PUT', body: form });
}

export const deletePersonaPhoto = (id: number) =>
  request<void>(`/v1/ai-personas/${id}/photo`, { method: 'DELETE' });

/** 사진 조회 주소. 인증 헤더를 붙여 불러와야 한다 (usePersonaPhoto) */
export const personaPhotoUrl = (id: number) => apiUrl(`/v1/ai-personas/${id}/photo`);
