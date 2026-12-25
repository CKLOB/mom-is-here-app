import { Platform } from 'react-native';

import { filePart } from '@/shared/lib/file-part';
import { apiUrl, request } from '@/shared/api';

export type PersonaTone = 'GENTLE' | 'METICULOUS' | 'CHEERFUL' | 'PRACTICAL';

export type AiPersona = {
  id: number;
  name: string;
  relationLabel: string;
  traits: string | null;
  tonePreset: PersonaTone | null;
  voiceKey?: string | null;
  hasPhoto: boolean;
  createdAt: string;
  updatedAt: string;
};

export const PERSONA_LIMIT = 5;
export const NAME_MAX = 20;
export const RELATION_MAX = 10;
export const TRAITS_MAX = 500;
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export type PersonaBody = {
  name: string;
  relationLabel: string;
  traits?: string;
  tonePreset?: PersonaTone | null;
  voiceKey?: string;
};

export type PersonaPhotoFile = { uri: string; name?: string | null; mimeType?: string | null };

export const fetchPersonas = () => request<AiPersona[]>('/v1/ai-personas');

export const createPersona = (body: PersonaBody) =>
  request<AiPersona>('/v1/ai-personas', { method: 'POST', body });

export const updatePersona = (id: number, body: Partial<PersonaBody>) =>
  request<AiPersona>(`/v1/ai-personas/${id}`, { method: 'PATCH', body });

export const deletePersona = (id: number) =>
  request<void>(`/v1/ai-personas/${id}`, { method: 'DELETE' });

export async function uploadPersonaPhoto(id: number, file: PersonaPhotoFile) {
  const type = file.mimeType ?? 'image/jpeg';
  const name = file.name ?? `photo.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('photo', await (await fetch(file.uri)).blob(), name);
  } else {
    form.append('photo', filePart(file.uri, name, type));
  }
  return request<AiPersona>(`/v1/ai-personas/${id}/photo`, { method: 'PUT', body: form });
}

export const deletePersonaPhoto = (id: number) =>
  request<void>(`/v1/ai-personas/${id}/photo`, { method: 'DELETE' });

export type DefaultVoice = {
  key: string;
  persona: 'MOM' | 'DAD';
  name: string;
  previewUrl: string | null;
};

export const fetchDefaultVoices = (relationLabel: string) =>
  request<DefaultVoice[]>(
    `/v1/ai-voice/defaults?relationLabel=${encodeURIComponent(relationLabel)}`,
  );

export const personaPhotoUrl = (id: number) => apiUrl(`/v1/ai-personas/${id}/photo`);
