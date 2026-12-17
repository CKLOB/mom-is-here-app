import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SocialProvider } from '@/shared/ui';
import {
  myTips as seedMyTips,
  posts as seedPosts,
  user,
  voiceLogs as seedVoiceLogs,
  type MyTip,
  type Perm,
  type PermKey,
  type Post,
  type StyleId,
  type VoiceLog,
} from './mock';

type NagLevel = 1 | 2 | 3;
export type DemoState = 'normal' | 'empty' | 'loading' | 'error';
export type Theme = 'system' | 'light' | 'dark';
export type FontScale = 'md' | 'lg' | 'xl';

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
    /** 부모 AI 클론 요청·이용 (서버 CLONE) */
    clone: boolean;
    share: boolean;
  };
  posts: Post[];
  toast: string | null;
  /** 로그인한 소셜 계정 (데모: 고른 버튼) */
  loginProvider: SocialProvider | null;
  /** 새로 가입했지만 약관·온보딩을 아직 끝내지 않은 회원 ID. 다시 로그인하면 이어서 하게 한다 */
  pendingOnboarding: string | null;
  readNotis: string[];
  demoState: DemoState;
  theme: Theme;
  fontScale: FontScale;
  feedback: Record<string, 'up' | 'down'>;
  region: string;
  myTips: MyTip[];
  /** 내가 받은 맞춤 가이드 ID. 서버에 목록이 없어 기기에 기록한다(최신순) */
  myGuideIds: number[];
  voiceLogs: VoiceLog[];
  voiceKeep: 'none' | '7d';
  ttsVoice: 'calm' | 'bright';
  perms: Record<PermKey, Perm>;
  /** 부모(데모: 아빠) 음성 클로닝 상태 (AI-05) */
  parentVoice: 'none' | 'active';

  finishOnboarding: (style: StyleId, areas: string[]) => void;
  setStyle: (s: StyleId) => void;
  set: (p: Partial<Store>) => void;
  toggleConsent: (k: keyof Store['consents']) => void;
  /** 자녀: 받은 답장을 가족 노하우로 저장해 달라고 요청 */
  /** 답한 부모: 저장 요청에 동의 */
  showToast: (t: string) => void;
  readNoti: (id: string) => void;
  readAllNotis: (ids: string[]) => void;
  setDemoState: (d: DemoState) => void;
  setFeedback: (id: string, v: 'up' | 'down' | null) => void;
  reset: () => void;
  addMyTip: (t: Pick<MyTip, 'title' | 'body' | 'category'>) => void;
  addMyGuide: (id: number) => void;
  removeVoiceLog: (id: string | 'all') => void;
  setPerm: (k: PermKey, v: Perm) => void;
};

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
    share: true,
  },
  posts: seedPosts,
  toast: null as string | null,
  loginProvider: null as SocialProvider | null,
  pendingOnboarding: null as string | null,
  readNotis: [] as string[],
  demoState: 'normal' as DemoState,
  theme: 'system' as Theme,
  fontScale: 'md' as FontScale,
  feedback: {} as Record<string, 'up' | 'down'>,
  region: user.region,
  myTips: seedMyTips,
  myGuideIds: [] as number[],
  voiceLogs: seedVoiceLogs,
  voiceKeep: 'none' as 'none' | '7d',
  ttsVoice: 'calm' as 'calm' | 'bright',
  perms: { mic: 'ask', calendar: 'granted', push: 'ask' } as Record<PermKey, Perm>,
  parentVoice: 'none' as 'none' | 'active',
});

/** 더는 쓰지 않아 저장소에서 지우는 옛 키 */
const REMOVED = [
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
  'familyRecipes',
];

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...seed(),
      finishOnboarding: (style, helpAreas) =>
        set({ onboarded: true, style, helpAreas, pendingOnboarding: null }),
      setStyle: (style) => set({ style }),
      set: (p) => set(p),
      toggleConsent: (k) => set((s) => ({ consents: { ...s.consents, [k]: !s.consents[k] } })),
      showToast: (t) => {
        clearTimeout(toastTimer);
        set({ toast: t });
        toastTimer = setTimeout(() => get().toast === t && set({ toast: null }), 2200);
      },
      readNoti: (id) =>
        set((s) => ({ readNotis: s.readNotis.includes(id) ? s.readNotis : [...s.readNotis, id] })),
      readAllNotis: (ids) => set((s) => ({ readNotis: [...new Set([...s.readNotis, ...ids])] })),
      setDemoState: (demoState) => set({ demoState }),
      setFeedback: (id, v) =>
        set((s) => {
          const f = { ...s.feedback };
          if (v) f[id] = v;
          else delete f[id];
          return { feedback: f };
        }),
      reset: () => set(seed()),
      addMyTip: (t) =>
        set((s) => ({
          myTips: [{ ...t, id: 'mt' + Date.now(), status: 'review', when: '방금' }, ...s.myTips],
        })),
      addMyGuide: (id) =>
        set((s) => ({ myGuideIds: [id, ...s.myGuideIds.filter((x) => x !== id)].slice(0, 20) })),
      removeVoiceLog: (id) =>
        set((s) => ({ voiceLogs: id === 'all' ? [] : s.voiceLogs.filter((v) => v.id !== id) })),
      setPerm: (k, v) => set((s) => ({ perms: { ...s.perms, [k]: v } })),
    }),
    {
      name: 'ummawatda-demo',
      storage: createJSONStorage(() => AsyncStorage),
      version: 9,
      partialize: ({ toast: _t, demoState: _d, ...rest }) => rest,
      // v2: 목데이터 이름 변경 — 저장된 글·대화를 새 시드로 교체(온보딩 상태는 유지)
      // v3: 기획서 18개 기능에 맞춤 — 통화·카메라 권한 제거, 가족 노하우 저장 요청 상태 추가
      // v4: 휴대폰 번호 가입 → 소셜 로그인 (phone 제거)
      // v5: AI 채팅을 서버로 옮김 (chat 제거)
      // v6: 동의에 부모 AI 클론(clone) 추가
      // v7: 하루 최대 잔소리 횟수(nagMax) 제거 — 서버가 강도로 정한다
      // v8: 클론 인터뷰 진행도(interviewDone)·끄기(cloneOff) 제거 — 서버 클론 상태를 쓴다
      // v9: 서버로 옮긴 목데이터(장보기·팁·질문·가족·루틴·브리핑 상태) 제거
      migrate: (old, version) => {
        const s = seed();
        const o = Object.fromEntries(
          Object.entries(old as Record<string, unknown>).filter(([k]) => !REMOVED.includes(k)),
        ) as Store;
        const next = version < 2 ? { ...o, posts: s.posts } : o;
        const { camera: _c, ...perms } = (o.perms ?? s.perms) as Store['perms'] & {
          camera?: unknown;
        };
        return {
          ...next,
          perms,
          consents: { ...s.consents, ...(o.consents ?? {}) },
          voiceLogs: s.voiceLogs,
          loginProvider: o.loginProvider ?? null,
          pendingOnboarding: (o as { pendingOnboarding?: string | null }).pendingOnboarding ?? null,
        } as Store;
      },
    },
  ),
);
