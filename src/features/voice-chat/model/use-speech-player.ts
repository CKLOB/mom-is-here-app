import { useEffect, useRef } from 'react';
import { AudioContext, AudioManager, type AudioBufferSourceNode } from 'react-native-audio-api';

/** 서버가 만든 mp3 음성을 재생한다. 새로 재생하면 이전 재생은 멈춘다 */
export function useSpeechPlayer() {
  const context = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);

  const stop = () => {
    const s = source.current;
    source.current = null;
    if (s) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
    }
  };

  /** 끝까지 재생되면 resolve, stop()으로 멈추면 바로 resolve */
  const play = async (audio: ArrayBuffer): Promise<void> => {
    stop();
    AudioManager.setSystemOptions({
      ios: { category: 'playback', mode: 'spokenAudio', options: ['defaultToSpeaker'] },
    });
    await AudioManager.setAudioSessionActivity(true);
    context.current ??= new AudioContext();
    const buffer = await context.current.decodeAudioData(audio);
    await new Promise<void>((resolve) => {
      const node = context.current!.createBufferSource();
      node.buffer = buffer;
      node.connect(context.current!.destination);
      node.onended = () => {
        if (source.current === node) source.current = null;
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
