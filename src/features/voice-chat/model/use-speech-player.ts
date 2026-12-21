import { useEffect, useRef } from 'react';
import { AudioContext, AudioManager, type AudioBufferSourceNode } from 'react-native-audio-api';

export function useSpeechPlayer() {
  const context = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const finish = useRef<(() => void) | null>(null);

  const stop = () => {
    const s = source.current;
    source.current = null;
    finish.current?.();
    finish.current = null;
    if (s) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
    }
  };

  const play = async (audio: ArrayBuffer): Promise<void> => {
    stop();
    AudioManager.setSystemOptions({
      ios: { category: 'playback', mode: 'spokenAudio', options: ['defaultToSpeaker'] },
    });
    await AudioManager.setAudioSessionActivity(true);
    context.current ??= new AudioContext();
    const buffer = await context.current.decodeAudioData(audio);
    await new Promise<void>((resolve) => {
      finish.current = resolve;
      const node = context.current!.createBufferSource();
      node.buffer = buffer;
      node.connect(context.current!.destination);
      node.onended = () => {
        if (source.current === node) source.current = null;
        finish.current = null;
        resolve();
      };
      source.current = node;
      node.start();
    });
  };

  useEffect(
    () => () => {
      stop();
      context.current?.close().catch(() => {});
      context.current = null;
    },
    [],
  );

  return { play, stop };
}
