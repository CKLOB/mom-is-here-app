import { useCallback, useEffect, useRef, useState } from 'react';

import { useRefreshRoutines, type CreateRoutineBody } from '@/entities/routine';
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
  notice: string;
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
  notice: '',
  muted: false,
  speaker: true,
  summary: '',
  candidates: [],
  endedByLimit: false,
  error: null,
  retryable: false,
  registered: [],
};

export function useAiCall() {
  const [state, setState] = useState<CallState>(INITIAL);
  const refreshRoutines = useRefreshRoutines();
  const patch = (p: Partial<CallState>) => setState((s) => ({ ...s, ...p }));

  const session = useRef<AiCallSession | null>(null);
  const audio = useRef<DeviceAudio | null>(null);
  const callId = useRef<number | null>(null);
  const userEnded = useRef(false);
  const checkIn = useRef<number | null>(null);
  const startSeq = useRef(0);
  const muted = useRef(false);
  const speaker = useRef(true);
  const gotSummary = useRef(false);
  const summaryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanup = useCallback(async () => {
    if (summaryTimer.current) clearTimeout(summaryTimer.current);
    summaryTimer.current = null;
    const a = audio.current;
    audio.current = null;
    session.current = null;
    await a?.stop().catch(() => {});
  }, []);

  const fail = useCallback((failure: CallFailure | 'mic') => {
    setState((s) => ({
      ...s,
      phase: 'failed',
      error: failure === 'mic' ? tr(messages).mic : tr(messages).failure[failure],
      retryable: failure === 'provider' || failure === 'network' || failure === 'ticket',
    }));
  }, []);

  const endNative = useCallback(() => {
    if (checkIn.current === null) return;
    checkInCallNative?.endCall(checkIn.current);
    checkIn.current = null;
  }, []);

  const finish = useCallback(
    async (id: number, stats: CallStats) => {
      await endAiCall(request, id, stats).catch(() => {});
      endNative();
    },
    [endNative],
  );

  const start = useCallback(
    async (body: StartAiCallBody) => {
      setState({ ...INITIAL, phase: 'connecting', speaker: speaker.current });
      const token = ++startSeq.current;
      const cancelled = () => startSeq.current !== token;
      userEnded.current = false;
      checkIn.current = body.checkInCallId ?? null;
      muted.current = false;
      gotSummary.current = false;
      const { checkInCallId } = body;
      try {
        const device = createDeviceAudio(
          (frame) => session.current?.sendAudio(frame),
          speaker.current,
          checkInCallId ? () => waitForCallAudio(checkInCallId) : undefined,
        );
        audio.current = device;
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
        callId.current = res.callId;
        patch({ notice: res.notice });

        const s = new AiCallSession(res, device, {
          onListening: () => patch({ phase: 'live' }),
          onSummary: ({ summary, taskCandidates }) => {
            gotSummary.current = true;
            setState((cur) => ({
              ...cur,
              summary,
              candidates: taskCandidates,
              endedByLimit: !userEnded.current,
              phase: 'summary',
            }));
          },
          onClosed: ({ failure, stats }) => {
            void cleanup();
            void finish(res.callId, stats);
            if (gotSummary.current) return;
            if (failure) fail(failure);
            else patch({ phase: 'summary' });
          },
        });
        session.current = s;
        s.connect();
      } catch (e) {
        await cleanup();
        endNative();
        if (e instanceof MicPermissionError) fail('mic');
        else if (
          e instanceof ApiError &&
          (e.status === 409 || e.status === 404) &&
          body.checkInCallId
        )
          patch({
            phase: 'failed',
            error: tr(messages).expired,
            retryable: false,
          });
        else
          patch({
            phase: 'failed',
            error: tr(messages).startFailed,
            retryable: true,
          });
      }
    },
    [cleanup, endNative, fail, finish],
  );

  const toggleMute = useCallback(() => {
    muted.current = !muted.current;
    session.current?.control(muted.current ? 'mute' : 'unmute');
    patch({ muted: muted.current });
  }, []);

  const toggleSpeaker = useCallback(() => {
    const next = !speaker.current;
    speaker.current = next;
    patch({ speaker: next });
    void audio.current?.setSpeaker(next).catch(() => {
      if (speaker.current !== next) return;
      speaker.current = !next;
      patch({ speaker: !next });
    });
  }, []);

  const interrupt = useCallback(() => session.current?.control('interrupt'), []);

  const end = useCallback(() => {
    userEnded.current = true;
    patch({ phase: 'ending' });
    const a = audio.current;
    audio.current = null;
    a?.clear();
    void a?.stop().catch(() => {});
    endNative();
    session.current?.end();
    summaryTimer.current = setTimeout(() => session.current?.abort(), SUMMARY_WAIT_MS);
  }, [endNative]);

  const registerTask = useCallback(
    async (index: number, body: CreateRoutineBody) => {
      const id = callId.current;
      if (id === null) throw new Error('통화 ID가 없어 작업을 등록할 수 없어요');
      const routine = await registerAiCallTask(request, id, {
        ...body,
        name: body.name.trim().slice(0, TASK_NAME_MAX),
      });
      setState((s) => ({ ...s, registered: [...s.registered, index] }));
      void refreshRoutines();
      return routine;
    },
    [refreshRoutines],
  );

  const reset = useCallback(() => setState({ ...INITIAL, speaker: speaker.current }), []);

  useEffect(() => {
    const native = checkInCallNative;
    if (!native) return;
    const sub = native.addListener('onEnd', (e) => {
      if (e.checkInCallId !== checkIn.current) return;
      if (session.current) end();
      else startSeq.current++;
    });
    return () => sub.remove();
  }, [end]);

  useEffect(
    () => () => {
      startSeq.current++;
      session.current?.abort();
      void cleanup();
      endNative();
    },
    [cleanup, endNative],
  );

  return { ...state, start, toggleMute, toggleSpeaker, interrupt, end, registerTask, reset };
}
