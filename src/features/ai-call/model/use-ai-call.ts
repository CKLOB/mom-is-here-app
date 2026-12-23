import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { useRefreshRoutines, type CreateRoutineBody } from '@/entities/routine';

import { createAiCall } from './call-controller';
import { findCheckInCall, releaseCheckInCall } from './check-in-session';

export function useAiCall(checkInCallId = 0) {
  const [call] = useState(() => findCheckInCall(checkInCallId) ?? createAiCall());
  const state = useSyncExternalStore(call.subscribe, call.getState, call.getState);
  const refreshRoutines = useRefreshRoutines();

  const registerTask = useCallback(
    async (index: number, body: CreateRoutineBody) => {
      const routine = await call.registerTask(index, body);
      void refreshRoutines();
      return routine;
    },
    [call, refreshRoutines],
  );

  useEffect(
    () => () => {
      call.dispose();
      releaseCheckInCall(call);
    },
    [call],
  );

  const { start, end, toggleMute, toggleSpeaker, interrupt, reset } = call;
  return { ...state, start, end, toggleMute, toggleSpeaker, interrupt, reset, registerTask };
}
