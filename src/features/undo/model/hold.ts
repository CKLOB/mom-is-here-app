import { AppState } from 'react-native';
import { create } from 'zustand';

import { TOAST_ACTION_MS, useStore } from '@/entities/demo';
import { tr } from '@/shared/lib/i18n';

import { messages } from './messages';

type Held = {
  key: string;
  message: string;
  run: () => Promise<unknown>;
  timer: ReturnType<typeof setTimeout>;
};

const useHeld = create<{ keys: readonly string[] }>(() => ({ keys: [] }));

let held: Held | null = null;

const release = (key: string) =>
  useHeld.setState((s) => ({ keys: s.keys.filter((k) => k !== key) }));

const hideToast = (h: Held) => {
  if (useStore.getState().toast === h.message)
    useStore.getState().set({ toast: null, toastAction: null });
};

const take = () => {
  const h = held;
  held = null;
  if (h) clearTimeout(h.timer);
  return h;
};

function commit() {
  const h = take();
  if (!h) return;
  hideToast(h);
  void h
    .run()
    .catch(() => {})
    .finally(() => release(h.key));
}

export function undoHeld(key: string) {
  if (held?.key !== key) return;
  const h = take();
  if (!h) return;
  hideToast(h);
  release(key);
}

export function holdWithUndo(key: string, message: string, run: () => Promise<unknown>) {
  if (useHeld.getState().keys.includes(key)) return;
  commit();
  held = { key, message, run, timer: setTimeout(commit, TOAST_ACTION_MS) };
  useHeld.setState((s) => ({ keys: [...s.keys, key] }));
  useStore
    .getState()
    .showToast(message, { label: tr(messages).undo, onPress: () => undoHeld(key) });
}

export const useHeldKeys = () => useHeld((s) => s.keys);

AppState.addEventListener('change', (state) => {
  if (state !== 'active') commit();
});
