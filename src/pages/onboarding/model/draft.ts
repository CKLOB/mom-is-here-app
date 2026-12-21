import { create } from 'zustand';

import type { StyleId } from '@/entities/demo';

/** 설문 단계마다 화면이 따로라서, 고른 값을 단계 사이에 들고 있는다. 저장하지 않고 앱을 닫으면 사라진다 */
type Draft = {
  name: string;
  region: string;
  setName: (v: string) => void;
  setRegion: (v: string) => void;
  areas: string[];
  style: StyleId;
  laundry: number;
  trash: string[];
  setAreas: (v: string[]) => void;
  setStyle: (v: StyleId) => void;
  setLaundry: (v: number) => void;
  setTrash: (v: string[]) => void;
  reset: () => void;
};

const initial = {
  name: '',
  region: '서울',
  areas: ['집안일', '요리', '일정'],
  style: 'gentle' as StyleId,
  laundry: 7,
  trash: ['화', '금'],
};

export const useOnboardingDraft = create<Draft>((set) => ({
  ...initial,
  setName: (name) => set({ name }),
  setRegion: (region) => set({ region }),
  setAreas: (areas) => set({ areas }),
  setStyle: (style) => set({ style }),
  setLaundry: (laundry) => set({ laundry }),
  setTrash: (trash) => set({ trash }),
  reset: () => set(initial),
}));
