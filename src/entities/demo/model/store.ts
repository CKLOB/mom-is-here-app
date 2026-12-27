import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useShallow } from 'zustand/react/shallow';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SocialProvider } from '@/shared/ui';
import { type Perm, type PermKey, type StyleId } from './mock';

type NagLevel = 1 | 2 | 3;
export type DemoState = 'normal' | 'empty' | 'loading' | 'error';
export type Theme = 'system' | 'light' | 'dark';
export type FontScale = 'md' | 'lg' | 'xl';

export type PhoneAgentKey = 'sms' | 'call' | 'aiCall' | 'openApp' | 'deliveryCart';
export type MapAppId = 'naver' | 'kakao' | 'google' | 'apple';

export type ToastAction = { label: string; onPress: () => void };

export const TOAST_ACTION_MS = 4500;
const toastMs = (text: string) => Math.min(4500, Math.max(2200, 1000 + text.length * 70));

export type Store = {
  onboarded: boolean;
  style: StyleId;
  helpAreas: string[];
  nagLevel: NagLevel;
  quietFrom: string;
  quietTo: string;
  calendarLinked: boolean;
  consents: {
    family: boolean;
    calendar: boolean;
    voice: boolean;
    voiceClone: boolean;
    clone: boolean;
  };
  toast: string | null;
  toastAction: ToastAction | null;
  loginProvider: SocialProvider | null;
  demoState: DemoState;
  theme: Theme;
  fontScale: FontScale;
  feedback: Record<string, 'up' | 'down'>;
  region: string;
  tutorialPending: boolean;
  checkIn: CheckInSetting;
  personaId: number | null;
  myGuideIds: number[];
  blockedTipAuthors: number[];
  perms: Record<PermKey, Perm>;
  pushAsked: boolean;
  pushToTalk: boolean;
  phoneAgent: Record<PhoneAgentKey, boolean>;
  mapApp: MapAppId | null;
  /** 로그인 전에 연 초대 링크의 앱 경로. 로그인을 마치면 이 화면으로 돌아간다 */
  pendingInvite: string | null;

  finishOnboarding: (style: StyleId, areas: string[]) => void;
  setStyle: (s: StyleId) => void;
  set: (p: Partial<Store>) => void;
  toggleConsent: (k: keyof Store['consents']) => void;
  showToast: (t: string, action?: ToastAction) => void;
  setDemoState: (d: DemoState) => void;
  setFeedback: (id: string, v: 'up' | 'down' | null) => void;
  reset: () => void;
  clearAccount: () => void;
  addMyGuide: (id: number) => void;
  blockTipAuthor: (memberId: number) => void;
  setPerm: (k: PermKey, v: Perm) => void;
};

export type CheckInCycle = 'daily' | 'every2' | 'weekly';
export type CheckInSlot = 'morning' | 'afternoon' | 'evening';
export type CheckInSetting = { enabled: boolean; cycle: CheckInCycle; slot: CheckInSlot };

const seed = () => ({
  onboarded: false,
  style: 'gentle' as StyleId,
  helpAreas: ['집안일', '요리', '일정'],
  nagLevel: 2 as NagLevel,
  quietFrom: '23:00',
  quietTo: '08:00',
  calendarLinked: true,
  consents: {
    family: true,
    calendar: true,
    voice: true,
    voiceClone: false,
    clone: false,
  },
  toast: null as string | null,
  toastAction: null as ToastAction | null,
  loginProvider: null as SocialProvider | null,
  demoState: 'normal' as DemoState,
  theme: 'system' as Theme,
  fontScale: 'md' as FontScale,
  feedback: {} as Record<string, 'up' | 'down'>,
  region: '서울',
  tutorialPending: false,
  checkIn: { enabled: false, cycle: 'every2', slot: 'evening' } as CheckInSetting,
  personaId: null as number | null,
  myGuideIds: [] as number[],
  blockedTipAuthors: [] as number[],
  perms: { mic: 'ask', calendar: 'granted', push: 'ask' } as Record<PermKey, Perm>,
  pushAsked: false,
  pushToTalk: false,
  mapApp: null as MapAppId | null,
  phoneAgent: {
    sms: false,
    call: false,
    aiCall: false,
    openApp: false,
    deliveryCart: false,
  } as Record<PhoneAgentKey, boolean>,
  pendingInvite: null as string | null,
});

const REMOVED = [
  'voiceLogs',
  'voiceKeep',
  'ttsVoice',
  'parentVoice',
  'readNotis',
  'pendingOnboarding',
  'myTips',
  'phone',
  'chat',
  'nagMax',
  'interviewDone',
  'cloneOff',
  'doneBriefings',
  'dismissedBriefings',
  'doneChores',
  'snoozedChores',
  'briefEdits',
  'shopping',
  'tips',
  'questions',
  'people',
  'chores',
  'myEvents',
  'posts',
  'familyRecipes',
];

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...seed(),
      finishOnboarding: (style, helpAreas) =>
        set({ onboarded: true, style, helpAreas, tutorialPending: true, pushAsked: true }),
      setStyle: (style) => set({ style }),
      set: (p) => set(p),
      toggleConsent: (k) => set((s) => ({ consents: { ...s.consents, [k]: !s.consents[k] } })),
      showToast: (t, action) => {
        clearTimeout(toastTimer);
        set({ toast: t, toastAction: action ?? null });
        toastTimer = setTimeout(
          () => get().toast === t && set({ toast: null, toastAction: null }),
          action ? TOAST_ACTION_MS : toastMs(t),
        );
      },
      setDemoState: (demoState) => set({ demoState }),
      setFeedback: (id, v) =>
        set((s) => {
          const f = { ...s.feedback };
          if (v) f[id] = v;
          else delete f[id];
          return { feedback: f };
        }),
      reset: () => set(seed()),
      clearAccount: () =>
        set((s) => ({ ...seed(), theme: s.theme, fontScale: s.fontScale, perms: s.perms })),
      addMyGuide: (id) =>
        set((s) => ({ myGuideIds: [id, ...s.myGuideIds.filter((x) => x !== id)].slice(0, 20) })),
      blockTipAuthor: (memberId) =>
        set((s) => ({
          blockedTipAuthors: [...s.blockedTipAuthors.filter((x) => x !== memberId), memberId],
        })),
      setPerm: (k, v) => set((s) => ({ perms: { ...s.perms, [k]: v } })),
    }),
    {
      name: 'ummawatda-demo',
      storage: createJSONStorage(() => AsyncStorage),
      version: 17,
      partialize: ({ toast: _t, toastAction: _a, demoState: _d, ...rest }) => rest,
      migrate: (old, version) => {
        const s = seed();
        const o = Object.fromEntries(
          Object.entries(old as Record<string, unknown>).filter(([k]) => !REMOVED.includes(k)),
        ) as Store;
        const { camera: _c, ...perms } = (o.perms ?? s.perms) as Store['perms'] & {
          camera?: unknown;
        };
        return {
          ...o,
          perms,
          consents: { ...s.consents, ...(o.consents ?? {}) },
          phoneAgent: { ...s.phoneAgent, ...(o.phoneAgent ?? {}) },
          loginProvider: o.loginProvider ?? null,
        } as Store;
      },
    },
  ),
);

export const useAppStore = () =>
  useStore(useShallow(({ toast: _t, toastAction: _a, ...rest }: Store) => rest));
