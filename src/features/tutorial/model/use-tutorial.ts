import { create } from 'zustand';

import { STEPS, type TabId } from './steps';

export type Rect = { x: number; y: number; width: number; height: number };

type Tutorial = {
  step: number;
  rects: Partial<Record<TabId, Rect>>;
  register: (id: TabId, rect: Rect) => void;
  next: () => void;
  tapped: (id: TabId) => void;
  reset: () => void;
};

export const useTutorial = create<Tutorial>((set, get) => ({
  step: 0,
  rects: {},
  register: (id, rect) => set((s) => ({ rects: { ...s.rects, [id]: rect } })),
  next: () => set((s) => ({ step: Math.min(s.step + 1, STEPS.length - 1) })),
  tapped: (id) => {
    const cur = STEPS[get().step];
    if (cur.tap && cur.tab === id) get().next();
  },
  reset: () => set({ step: 0 }),
}));
