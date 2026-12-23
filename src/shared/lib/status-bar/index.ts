import { useEffect } from 'react';
import { create } from 'zustand';

const useLightBarStore = create<{ count: number }>(() => ({ count: 0 }));

export const useForcedLightStatusBar = () => useLightBarStore((s) => s.count > 0);

export function useLightStatusBar() {
  useEffect(() => {
    useLightBarStore.setState((s) => ({ count: s.count + 1 }));
    return () => useLightBarStore.setState((s) => ({ count: Math.max(0, s.count - 1) }));
  }, []);
}
