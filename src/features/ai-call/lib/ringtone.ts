import { AudioContext, AudioManager } from 'react-native-audio-api';

const NOTES = [1047, 1319, 1568, 1319, 1047, 1319, 1568, 1319];
const NOTE_GAP = 0.18;
const PAUSE = 1.4;
const PEAK = 0.22;

export type Ringtone = { stop(release: boolean): void };

export function startRingtone(durationSec: number): Ringtone {
  let context: AudioContext | null = null;
  let stopped = false;
  let releaseSession = false;

  const close = () => {
    const c = context;
    context = null;
    c?.close().catch(() => {});
    if (releaseSession) AudioManager.setAudioSessionActivity(false).catch(() => {});
  };

  void (async () => {
    try {
      AudioManager.setSystemOptions({
        ios: { category: 'soloAmbient', mode: 'default', options: [] },
      });
      await AudioManager.setAudioSessionActivity(true);
      if (stopped) return close();
      context = new AudioContext();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      gain.gain.setValueAtTime(0, context.currentTime);
      osc.connect(gain);
      gain.connect(context.destination);
      const begin = context.currentTime + 0.05;
      const cycle = NOTES.length * NOTE_GAP + PAUSE;
      for (let start = 0; start < durationSec; start += cycle) {
        NOTES.forEach((freq, i) => {
          const t = begin + start + i * NOTE_GAP;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(PEAK, t + 0.01);
          gain.gain.setTargetAtTime(0, t + 0.03, 0.05);
        });
      }
      osc.start(begin);
      osc.stop(begin + durationSec);
    } catch {
      close();
    }
  })();

  return {
    stop(release) {
      stopped = true;
      releaseSession = release;
      close();
    },
  };
}
