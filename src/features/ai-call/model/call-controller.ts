import type { CreateRoutineBody, Routine } from '@/entities/routine';
import { ApiError, request } from '@/shared/api';
import { checkInCallNative, waitForCallAudio } from '@/shared/lib/check-in-call-native';
import { tr } from '@/shared/lib/i18n';

import { endAiCall, registerAiCallTask, startAiCall, type StartAiCallBody } from '../api/ai-calls';
import { createDeviceAudio, MicPermissionError, type DeviceAudio } from '../lib/device-audio';
import { AiCallSession, type CallStats } from './call-session';
import { messages } from './messages';
import { type CallFailure, type TaskCandidate } from './protocol';

export type CallPhase = 'idle' | 'connecting' | 'live' | 'ending' | 'summary' | 'failed';

export const TASK_NAME_MAX = 50;

const SUMMARY_WAIT_MS = 15_000;

export type CallState = {
  phase: CallPhase;
  liveAt: number | null;
  notice: string;
  clonedVoice: boolean;
  muted: boolean;
  speaker: boolean;
  summary: string;
  candidates: TaskCandidate[];
  endedByLimit: boolean;
  error: string | null;
  retryable: boolean;
  registered: number[];
};

const INITIAL: CallState = {
  phase: 'idle',
  liveAt: null,
  notice: '',
  clonedVoice: false,
  muted: false,
  speaker: true,
  summary: '',
  candidates: [],
  endedByLimit: false,
  error: null,
  retryable: false,
  registered: [],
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

  const cleanup = async () => {
    if (summaryTimer) clearTimeout(summaryTimer);
    summaryTimer = null;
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
    patch({ phase: 'ending' });
    const a = audio;
    audio = null;
    a?.clear();
    void a?.stop().catch(() => {});
    endNative();
    session?.end();
    summaryTimer = setTimeout(() => session?.abort(), SUMMARY_WAIT_MS);
  };

  const start = async (body: StartAiCallBody) => {
    setState({ ...INITIAL, phase: 'connecting', speaker: state.speaker });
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

      const res = await startAiCall(request, body);
      if (cancelled()) {
        void endAiCall(request, res.callId, { latenciesMs: [], bargeInCount: 0 }).catch(() => {});
        await cleanup();
        endNative();
        return;
      }
      callId = res.callId;
      patch({ notice: res.notice, clonedVoice: res.voiceSource === 'CLONED' });

      session = new AiCallSession(res, device, {
        onListening: () => patch({ phase: 'live', liveAt: state.liveAt ?? Date.now() }),
        onSummary: ({ summary, taskCandidates }) => {
          gotSummary = true;
          patch({
            summary,
            candidates: taskCandidates,
            endedByLimit: !userEnded,
            phase: 'summary',
          });
        },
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
      const muted = !state.muted;
      session?.control(muted ? 'mute' : 'unmute');
      patch({ muted });
    },
    toggleSpeaker: () => {
      const next = !state.speaker;
      patch({ speaker: next });
      void audio?.setSpeaker(next).catch(() => {
        if (state.speaker === next) patch({ speaker: !next });
      });
    },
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
    reset: () => setState({ ...INITIAL, speaker: state.speaker }),
    dispose: () => {
      startSeq++;
      session?.abort();
      void cleanup();
      endNative();
    },
  };
}
