import { Platform } from 'react-native';

import { request, requestRaw } from '@/shared/api';

/** 말한 음성을 글로 바꾼다. 서버는 음성과 글을 저장하지 않는다 */
export async function transcribeAudio(uri: string, type: string): Promise<string> {
  const form = new FormData();
  const name = `voice.${type.split('/')[1] ?? 'wav'}`;
  if (Platform.OS === 'web') {
    form.append('audio', await (await fetch(uri)).blob(), name);
  } else {
    // RN의 FormData는 { uri, name, type }으로 파일을 보낸다
    form.append('audio', { uri, name, type } as unknown as Blob);
  }
  const r = await request<{ text: string }>('/v1/ai-voice/transcriptions', {
    method: 'POST',
    body: form,
  });
  return r.text;
}

/** 읽어 준 음성(mp3). source가 CLONED면 부모가 등록한 목소리다. 어느 쪽이든 합성 음성이다 */
export type Speech = { audio: ArrayBuffer; source: 'CLONED' | 'DEFAULT' };

async function toSpeech(res: Response): Promise<Speech> {
  return {
    audio: await res.arrayBuffer(),
    source: res.headers.get('X-Voice-Source') === 'CLONED' ? 'CLONED' : 'DEFAULT',
  };
}

/** 글을 기본 합성 음성으로 읽는다 (1000자까지) */
export async function synthesizeSpeech(text: string): Promise<Speech> {
  return toSpeech(await requestRaw('/v1/ai-voice/speech', { method: 'POST', body: { text } }));
}

/**
 * 받은 AI 답변을 연결된 사람이 등록한 목소리로 읽는다.
 * 등록한 음색은 임의의 글이 아니라 AI 답변(aiMessageId)만 읽을 수 있다. 음색이 없으면 서버가 기본 음성으로 바꾼다.
 */
export async function synthesizeClonedSpeech(ownerId: number, aiMessageId: number) {
  return toSpeech(
    await requestRaw(`/v1/ai-voice/clones/${ownerId}/speech`, {
      method: 'POST',
      body: { aiMessageId },
    }),
  );
}
