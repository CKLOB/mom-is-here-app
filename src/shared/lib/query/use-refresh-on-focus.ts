import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

const TRANSITION_MS = 400;

export function useRefreshOnFocus() {
  const qc = useQueryClient();
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      const id = setTimeout(
        () => qc.refetchQueries({ type: 'active', stale: true }),
        TRANSITION_MS,
      );
      return () => clearTimeout(id);
    }, [qc]),
  );
}
