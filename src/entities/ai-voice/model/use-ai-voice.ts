import { useMutation } from '@tanstack/react-query';

import { synthesizeClonedSpeech, synthesizeSpeech, transcribeAudio } from '../api/ai-voice';

export const useTranscribe = () =>
  useMutation({
    mutationFn: ({ uri, type }: { uri: string; type: string }) => transcribeAudio(uri, type),
  });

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
