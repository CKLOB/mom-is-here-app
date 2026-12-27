import type { CreateRoutineBody, Routine } from '@/entities/routine';
import { ApiError, request } from '@/shared/api';
import { checkInCallNative, waitForCallAudio } from '@/shared/lib/check-in-call-native';
import { tr } from '@/shared/lib/i18n';

import { endAiCall, registerAiCallTask, startAiCall, type StartAiCallBody } from '../api/ai-calls';
import { createDeviceAudio, MicPermissionError, type DeviceAudio } from '../lib/device-audio';
import { AiCallSession, type AudioPort, type CallStats } from './call-session';
import { messages } from './messages';
import {
  SAMPLE_RATE,
  type CallFailure,
  type DeviceMessage,
  type TaskCandidate,
  type WebSource,
} from './protocol';

export type CallPhase = 'idle' | 'connecting' | 'live' | 'ending' | 'summary' | 'failed';

export const TASK_NAME_MAX = 50;

const SUMMARY_WAIT_MS = 15_000;
const RELEASE_MUTE_DELAY_MS = 350;
const THINKING_TIMEOUT_MS = 20_000;
const SPEAKING_TAIL_MS = 150;

export type CallState = {
  phase: CallPhase;
  liveAt: number | null;
  notice: string;
  clonedVoice: boolean;
  muted: boolean;
  speaker: boolean;
  pushToTalk: boolean;
  talking: boolean;
  thinking: boolean;
  aiSpeaking: boolean;
  summary: string;
  candidates: TaskCandidate[];
  endedByLimit: boolean;
  error: string | null;
  retryable: boolean;
  registered: number[];
  devices: DeviceMessage[];
  sources: WebSource[];
};

const INITIAL: CallState = {
  phase: 'idle',
  liveAt: null,
  notice: '',
  clonedVoice: false,
  muted: false,
  speaker: true,
  pushToTalk: false,
  talking: false,
  thinking: false,
  aiSpeaking: false,
  summary: '',
  candidates: [],
  endedByLimit: false,
  error: null,
  retryable: false,
  registered: [],
  devices: [],
  sources: [],
};

export type AiCallController = ReturnType<typeof createAiCall>;

export function createAiCall() {
  let state = INITIAL;
  const listeners = new Set<() => void>();
  const setState = (next: CallState) => {
    state = next;
    listeners.forEach((l) => l());
  };
  const patch = (p: Partial<CallState>) => setState({ ...state, ...p });

  let session: AiCallSession | null = null;
  let audio: DeviceAudio | null = null;
  let callId: number | null = null;
  let checkIn: number | null = null;
  let nativeEnd: { remove: () => void } | undefined;
  let userEnded = false;
  let gotSummary = false;
  let startSeq = 0;
  let summaryTimer: ReturnType<typeof setTimeout> | null = null;
  let micMuted = false;
  let muteTimer: ReturnType<typeof setTimeout> | null = null;
  let speakTimer: ReturnType<typeof setTimeout> | null = null;
  let thinkTimer: ReturnType<typeof setTimeout> | null = null;
  let speakingUntil = 0;

  const clearTurnTimers = () => {
    for (const t of [muteTimer, speakTimer, thinkTimer]) if (t) clearTimeout(t);
    muteTimer = speakTimer = thinkTimer = null;
    speakingUntil = 0;
  };

  const applyMic = () => {
    const want = state.muted || (state.pushToTalk && !state.talking);
    if (!session || want === micMuted) return;
    session.control(want ? 'mute' : 'unmute');
    micMuted = want;
  };

  const onAiAudio = (frame: ArrayBuffer) => {
    const now = Date.now();
    speakingUntil = Math.max(now, speakingUntil) + (frame.byteLength / 2 / SAMPLE_RATE) * 1000;
    if (thinkTimer) clearTimeout(thinkTimer);
    thinkTimer = null;
    if (!state.aiSpeaking || state.thinking) patch({ aiSpeaking: true, thinking: false });
    if (speakTimer) clearTimeout(speakTimer);
    speakTimer = setTimeout(
      () => patch({ aiSpeaking: false }),
      speakingUntil - now + SPEAKING_TAIL_MS,
    );
  };

  const onAiCleared = () => {
    speakingUntil = 0;
    if (speakTimer) clearTimeout(speakTimer);
    speakTimer = null;
    if (state.aiSpeaking) patch({ aiSpeaking: false });
  };

  const watch = (device: DeviceAudio): AudioPort => ({
    play: (frame) => {
      device.play(frame);
      onAiAudio(frame);
    },
    clear: () => {
      device.clear();
      onAiCleared();
    },
  });

  const cleanup = async () => {
    if (summaryTimer) clearTimeout(summaryTimer);
    summaryTimer = null;
    clearTurnTimers();
    const a = audio;
    audio = null;
    session = null;
    await a?.stop().catch(() => {});
  };

  const fail = (failure: CallFailure | 'mic') =>
    patch({
      phase: 'failed',
      error: failure === 'mic' ? tr(messages).mic : tr(messages).failure[failure],
      retryable: failure === 'provider' || failure === 'network' || failure === 'ticket',
    });

  const endNative = () => {
    nativeEnd?.remove();
    nativeEnd = undefined;
    if (checkIn === null) return;
    checkInCallNative?.endCall(checkIn);
    checkIn = null;
  };

  const finish = async (id: number, stats: CallStats) => {
    await endAiCall(request, id, stats).catch(() => {});
    endNative();
  };

  const end = () => {
    userEnded = true;
    clearTurnTimers();
    patch({ phase: 'ending', talking: false, thinking: false, aiSpeaking: false });
    const a = audio;
    audio = null;
    a?.clear();
    void a?.stop().catch(() => {});
    endNative();
    session?.end();
    summaryTimer = setTimeout(() => session?.abort(), SUMMARY_WAIT_MS);
  };

  const start = async (body: StartAiCallBody, capabilities?: Promise<string[]>) => {
    setState({
      ...INITIAL,
      phase: 'connecting',
      speaker: state.speaker,
      pushToTalk: state.pushToTalk,
    });
    micMuted = false;
    clearTurnTimers();
    const token = ++startSeq;
    const cancelled = () => startSeq !== token;
    const { checkInCallId } = body;
    userEnded = false;
    gotSummary = false;
    checkIn = checkInCallId ?? null;
    nativeEnd?.remove();
    nativeEnd = checkInCallId
      ? checkInCallNative?.addListener('onEnd', (e) => {
          if (e.checkInCallId !== checkIn) return;
          if (session) end();
          else if (state.phase === 'connecting') {
            startSeq++;
            patch({ phase: 'summary' });
          }
        })
      : undefined;
    try {
      const device = createDeviceAudio(
        (frame) => session?.sendAudio(frame),
        state.speaker,
        checkInCallId ? () => waitForCallAudio(checkInCallId) : undefined,
      );
      audio = device;
      await device.start();
      if (cancelled()) {
        await cleanup();
        endNative();
        return;
      }

      const deviceCapabilities = await capabilities?.catch(() => []);
      const res = await startAiCall(request, { ...body, deviceCapabilities });
      if (cancelled()) {
        void endAiCall(request, res.callId, { latenciesMs: [], bargeInCount: 0 }).catch(() => {});
        await cleanup();
        endNative();
        return;
      }
      callId = res.callId;
      patch({ notice: res.notice, clonedVoice: res.voiceSource === 'CLONED' });

      session = new AiCallSession(res, watch(device), {
        onListening: () => {
          patch({ phase: 'live', liveAt: state.liveAt ?? Date.now() });
          applyMic();
        },
        onSummary: ({ summary, taskCandidates }) => {
          gotSummary = true;
          patch({
            summary,
            candidates: taskCandidates,
            endedByLimit: !userEnded,
            phase: 'summary',
          });
        },
        onDevice: (m) => patch({ devices: [...state.devices, m] }),
        onSources: (sources) => patch({ sources }),
        onClosed: ({ clean, failure, stats }) => {
          void cleanup();
          void finish(res.callId, stats);
          if (gotSummary) {
            if (!clean && state.endedByLimit) patch({ endedByLimit: false });
            return;
          }
          if (failure) fail(failure);
          else patch({ phase: 'summary' });
        },
      });
      session.connect();
    } catch (e) {
      await cleanup();
      endNative();
      if (cancelled()) return;
      if (e instanceof MicPermissionError) fail('mic');
      else if (e instanceof ApiError && (e.status === 409 || e.status === 404) && checkInCallId)
        patch({ phase: 'failed', error: tr(messages).expired, retryable: false });
      else patch({ phase: 'failed', error: tr(messages).startFailed, retryable: true });
    }
  };

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start,
    end,
    toggleMute: () => {
      patch({ muted: !state.muted });
      applyMic();
    },
    setPushToTalk: (on: boolean) => {
      if (state.pushToTalk === on) return;
      if (muteTimer) clearTimeout(muteTimer);
      muteTimer = null;
      patch({ pushToTalk: on, talking: false, thinking: false });
      applyMic();
    },
    pressTalk: () => {
      if (!state.pushToTalk || state.phase !== 'live') return;
      if (muteTimer) clearTimeout(muteTimer);
      muteTimer = null;
      if (state.aiSpeaking || speakingUntil > Date.now()) session?.control('interrupt');
      if (thinkTimer) clearTimeout(thinkTimer);
      thinkTimer = null;
      patch({ talking: true, thinking: false });
      applyMic();
    },
    releaseTalk: () => {
      if (!state.talking) return;
      patch({ talking: false, thinking: true });
      muteTimer = setTimeout(() => {
        muteTimer = null;
        applyMic();
      }, RELEASE_MUTE_DELAY_MS);
      thinkTimer = setTimeout(() => {
        thinkTimer = null;
        patch({ thinking: false });
      }, THINKING_TIMEOUT_MS);
    },
    toggleSpeaker: () => {
      const next = !state.speaker;
      patch({ speaker: next });
      void audio?.setSpeaker(next).catch(() => {
        if (state.speaker === next) patch({ speaker: !next });
      });
    },
    deviceDone: (actionId: number) => session?.deviceResult(actionId),
    interrupt: () => session?.control('interrupt'),
    registerTask: async (index: number, body: CreateRoutineBody): Promise<Routine> => {
      if (callId === null) throw new Error('통화 ID가 없어 작업을 등록할 수 없어요');
      const routine = await registerAiCallTask(request, callId, {
        ...body,
        name: body.name.trim().slice(0, TASK_NAME_MAX),
      });
      patch({ registered: [...state.registered, index] });
      return routine;
    },
    reset: () => setState({ ...INITIAL, speaker: state.speaker, pushToTalk: state.pushToTalk }),
    dispose: () => {
      startSeq++;
      session?.abort();
      void cleanup();
      endNative();
    },
  };
}
