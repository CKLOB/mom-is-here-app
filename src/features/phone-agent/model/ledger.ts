import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { DeviceReport } from '@/entities/ai-chat';

const KEEP_MS = 24 * 60 * 60 * 1000;

type Ledger = {
  ran: Record<string, number>;
  unsent: Record<string, DeviceReport>;
};

export const useLedger = create<Ledger>()(
  persist((): Ledger => ({ ran: {}, unsent: {} }), {
    name: 'phone-agent-ledger',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

export const ledgerReady = () =>
  new Promise<void>((resolve) => {
    if (useLedger.persist.hasHydrated()) return resolve();
    const off = useLedger.persist.onFinishHydration(() => {
      off();
      resolve();
    });
  });

export function claim(actionId: number, now = Date.now()) {
  const { ran, unsent } = useLedger.getState();
  if (ran[actionId]) return false;
  const fresh = Object.entries(ran).filter(([, at]) => now - at < KEEP_MS);
  const kept = new Set(fresh.map(([id]) => id));
  useLedger.setState({
    ran: { ...Object.fromEntries(fresh), [actionId]: now },
    unsent: Object.fromEntries(Object.entries(unsent).filter(([id]) => kept.has(id))),
  });
  return true;
}

export const keepReport = (actionId: number, report: DeviceReport) =>
  useLedger.setState((s) => ({ unsent: { ...s.unsent, [actionId]: report } }));

export const dropReport = (actionId: number) =>
  useLedger.setState((s) => {
    const { [actionId]: _sent, ...unsent } = s.unsent;
    return { unsent };
  });

export const useDeviceRan = (actionId?: number | null) =>
  useLedger((s) => actionId != null && !!s.ran[actionId]);
