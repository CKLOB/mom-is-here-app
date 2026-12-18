import { useMutation } from '@tanstack/react-query';

import { synthesizeClonedSpeech, synthesizeSpeech, transcribeAudio } from '../api/ai-voice';

export const useTranscribe = () =>
  useMutation({
    mutationFn: ({ uri, type }: { uri: string; type: string }) => transcribeAudio(uri, type),
  });

/** 답변을 읽어 줄 음성을 만든다. ownerId가 있으면 그 사람이 등록한 목소리를 먼저 쓴다 */
export const useSpeak = () =>
  useMutation({
    mutationFn: ({
      text,
      messageId,
      ownerId,
    }: {
      text: string;
      messageId: number;
      ownerId?: number;
    }) =>
      ownerId ? synthesizeClonedSpeech(ownerId, messageId) : synthesizeSpeech(text.slice(0, 1000)),
  });
