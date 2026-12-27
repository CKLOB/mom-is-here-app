import { Platform } from 'react-native';

import { filePart } from '@/shared/lib/file-part';
import { request, requestRaw } from '@/shared/api';

export async function transcribeAudio(uri: string, type: string): Promise<string> {
  const form = new FormData();
  const name = `voice.${type.split('/')[1] ?? 'wav'}`;
  if (Platform.OS === 'web') {
    form.append('audio', await (await fetch(uri)).blob(), name);
  } else {
    form.append('audio', filePart(uri, name, type));
  }
  const r = await request<{ text: string }>('/v1/ai-voice/transcriptions', {
    method: 'POST',
    body: form,
  });
  return r.text;
}

export type Speech = { audio: ArrayBuffer; source: 'CLONED' | 'DEFAULT' };

async function toSpeech(res: Response): Promise<Speech> {
  return {
    audio: await res.arrayBuffer(),
    source: res.headers.get('X-Voice-Source') === 'CLONED' ? 'CLONED' : 'DEFAULT',
  };
}

export async function synthesizeSpeech(text: string): Promise<Speech> {
  return toSpeech(await requestRaw('/v1/ai-voice/speech', { method: 'POST', body: { text } }));
}

export type AlarmVoice = { voiceOwnerId?: number; personaId?: number };

export async function synthesizeAlarmSpeech(actionId: number, voice: AlarmVoice) {
  return toSpeech(
    await requestRaw(`/v1/ai-actions/${actionId}/voice`, { method: 'POST', body: voice }),
  );
}

export async function synthesizeClonedSpeech(ownerId: number, aiMessageId: number) {
  return toSpeech(
    await requestRaw(`/v1/ai-voice/clones/${ownerId}/speech`, {
      method: 'POST',
      body: { aiMessageId },
    }),
  );
}
