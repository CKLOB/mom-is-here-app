import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SocialProvider } from '@/shared/ui';
import {
  chores as seedChores,
  myTips as seedMyTips,
  people as seedPeople,
  posts as seedPosts,
  questions as seedQuestions,
  shopping as seedShopping,
  tips as seedTips,
  user,
  voiceLogs as seedVoiceLogs,
  type CalEvent,
  type Chore,
  type MyTip,
  type Perm,
  type PermKey,
  type Person,
  type Post,
  type Question,
  type Recipe,
  type ShopItem,
  type StyleId,
  type Tip,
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
  doneBriefings: string[];
  dismissedBriefings: string[];
  doneChores: string[];
  snoozedChores: string[];
  shopping: ShopItem[];
  tips: Tip[];
  posts: Post[];
  questions: Question[];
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
  people: Person[];
  chores: Chore[];
  briefEdits: Record<string, { title: string; when: string }>;
  region: string;
  myEvents: CalEvent[];
  myTips: MyTip[];
  familyRecipes: Recipe[];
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
  doneBriefing: (id: string) => void;
  dismissBriefing: (id: string) => void;
  toggleChore: (id: string) => void;
  snoozeChore: (id: string) => void;
  toggleShop: (id: string) => void;
  addShop: (name: string, group?: ShopItem['group']) => void;
  removeShop: (id: string) => void;
  toggleTipSave: (id: string) => void;
  addPost: (text: string, audience: string) => void;
  askParent: (to: string, text: string) => void;
  /** 자녀: 받은 답장을 가족 노하우로 저장해 달라고 요청 */
  requestFamily: (id: string) => void;
  /** 답한 부모: 저장 요청에 동의 */
  approveFamily: (id: string) => void;
  showToast: (t: string) => void;
  answerQuestion: (id: string, answer: string, toFamily: boolean) => void;
  readNoti: (id: string) => void;
  readAllNotis: (ids: string[]) => void;
  setDemoState: (d: DemoState) => void;
  setFeedback: (id: string, v: 'up' | 'down' | null) => void;
  reset: () => void;
  updatePerson: (id: string, p: Partial<Person>) => void;
  removePerson: (id: string) => void;
  setPostAudience: (id: string, audience: string) => void;
  removePost: (id: string) => void;
  saveChore: (c: Chore) => void;
  removeChore: (id: string) => void;
  editBriefing: (id: string, title: string, when: string) => void;
  addEvent: (e: CalEvent) => void;
  addMyTip: (t: Pick<MyTip, 'title' | 'body' | 'category'>) => void;
  addFamilyRecipe: (r: Recipe) => void;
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
  doneBriefings: [] as string[],
  dismissedBriefings: [] as string[],
  doneChores: [] as string[],
  snoozedChores: [] as string[],
  shopping: seedShopping,
  tips: seedTips,
  posts: seedPosts,
  questions: seedQuestions,
  toast: null as string | null,
  loginProvider: null as SocialProvider | null,
  pendingOnboarding: null as string | null,
  readNotis: [] as string[],
  demoState: 'normal' as DemoState,
  theme: 'system' as Theme,
  fontScale: 'md' as FontScale,
  feedback: {} as Record<string, 'up' | 'down'>,
  people: seedPeople,
  chores: seedChores,
  briefEdits: {} as Record<string, { title: string; when: string }>,
  region: user.region,
  myEvents: [] as CalEvent[],
  myTips: seedMyTips,
  familyRecipes: [] as Recipe[],
  voiceLogs: seedVoiceLogs,
  voiceKeep: 'none' as 'none' | '7d',
  ttsVoice: 'calm' as 'calm' | 'bright',
  perms: { mic: 'ask', calendar: 'granted', push: 'ask' } as Record<PermKey, Perm>,
  parentVoice: 'none' as 'none' | 'active',
});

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
      doneBriefing: (id) =>
        set((s) => ({
          doneBriefings: s.doneBriefings.includes(id)
            ? s.doneBriefings.filter((x) => x !== id)
            : [...s.doneBriefings, id],
        })),
      dismissBriefing: (id) => set((s) => ({ dismissedBriefings: [...s.dismissedBriefings, id] })),
      toggleChore: (id) =>
        set((s) => ({
          doneChores: s.doneChores.includes(id)
            ? s.doneChores.filter((x) => x !== id)
            : [...s.doneChores, id],
        })),
      snoozeChore: (id) => set((s) => ({ snoozedChores: [...s.snoozedChores, id] })),
      toggleShop: (id) =>
        set((s) => ({
          shopping: s.shopping.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
        })),
      addShop: (name, group = '식재료') =>
        set((s) => ({ shopping: [...s.shopping, { id: 's' + Date.now(), name, qty: '', group }] })),
      removeShop: (id) => set((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),
      toggleTipSave: (id) =>
        set((s) => ({
          tips: s.tips.map((t) =>
            t.id === id ? { ...t, saved: !t.saved, saves: t.saves + (t.saved ? -1 : 1) } : t,
          ),
        })),
      addPost: (text, audience) =>
        set((s) => ({
          posts: [
            {
              id: 'f' + Date.now(),
              author: '한국',
              mine: true,
              time: '방금',
              text,
              audience,
              reactions: [],
            },
            ...s.posts,
          ],
        })),
      askParent: (to, text) =>
        set((s) => ({
          questions: [
            { id: 'q' + Date.now(), to, text, status: 'waiting', asked: '방금' },
            ...s.questions,
          ],
        })),
      requestFamily: (id) =>
        set((s) => ({
          questions: s.questions.map((q) => (q.id === id ? { ...q, familyRequested: true } : q)),
        })),
      approveFamily: (id) =>
        set((s) => ({
          questions: s.questions.map((q) =>
            q.id === id ? { ...q, addedToFamily: true, familyRequested: false } : q,
          ),
        })),
      showToast: (t) => {
        clearTimeout(toastTimer);
        set({ toast: t });
        toastTimer = setTimeout(() => get().toast === t && set({ toast: null }), 2200);
      },
      answerQuestion: (id, answer, toFamily) =>
        set((s) => ({
          questions: s.questions.map((q) =>
            q.id === id
              ? { ...q, status: 'answered', answer, asked: '오늘', addedToFamily: toFamily }
              : q,
          ),
        })),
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
      updatePerson: (id, p) =>
        set((s) => ({ people: s.people.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
      removePerson: (id) => set((s) => ({ people: s.people.filter((x) => x.id !== id) })),
      setPostAudience: (id, audience) =>
        set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, audience } : p)) })),
      removePost: (id) => set((s) => ({ posts: s.posts.filter((p) => p.id !== id) })),
      saveChore: (c) =>
        set((s) => ({
          chores: s.chores.some((x) => x.id === c.id)
            ? s.chores.map((x) => (x.id === c.id ? c : x))
            : [...s.chores, c],
        })),
      removeChore: (id) => set((s) => ({ chores: s.chores.filter((x) => x.id !== id) })),
      editBriefing: (id, title, when) =>
        set((s) => ({ briefEdits: { ...s.briefEdits, [id]: { title, when } } })),
      addEvent: (e) => set((s) => ({ myEvents: [...s.myEvents, e] })),
      addMyTip: (t) =>
        set((s) => ({
          myTips: [{ ...t, id: 'mt' + Date.now(), status: 'review', when: '방금' }, ...s.myTips],
        })),
      addFamilyRecipe: (r) => set((s) => ({ familyRecipes: [r, ...s.familyRecipes] })),
      removeVoiceLog: (id) =>
        set((s) => ({ voiceLogs: id === 'all' ? [] : s.voiceLogs.filter((v) => v.id !== id) })),
      setPerm: (k, v) => set((s) => ({ perms: { ...s.perms, [k]: v } })),
    }),
    {
      name: 'ummawatda-demo',
      storage: createJSONStorage(() => AsyncStorage),
      version: 8,
      partialize: ({ toast: _t, demoState: _d, ...rest }) => rest,
      // v2: 목데이터 이름 변경 — 저장된 글·대화를 새 시드로 교체(온보딩 상태는 유지)
      // v3: 기획서 18개 기능에 맞춤 — 통화·카메라 권한 제거, 가족 노하우 저장 요청 상태 추가
      // v4: 휴대폰 번호 가입 → 소셜 로그인 (phone 제거)
      // v5: AI 채팅을 서버로 옮김 (chat 제거)
      // v6: 동의에 부모 AI 클론(clone) 추가
      // v7: 하루 최대 잔소리 횟수(nagMax) 제거 — 서버가 강도로 정한다
      // v8: 클론 인터뷰 진행도(interviewDone)·끄기(cloneOff) 제거 — 서버 클론 상태를 쓴다
      migrate: (old, version) => {
        const s = seed();
        const {
          phone: _p,
          chat: _chat,
          nagMax: _n,
          interviewDone: _i,
          cloneOff: _co,
          ...o
        } = old as Store & {
          phone?: unknown;
          chat?: unknown;
          nagMax?: unknown;
          interviewDone?: unknown;
          cloneOff?: unknown;
        };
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
