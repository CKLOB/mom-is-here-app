import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SocialProvider } from '@/shared/ui';
import { type Perm, type PermKey, type StyleId } from './mock';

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
  toast: string | null;
  /** 로그인한 소셜 계정 (데모: 고른 버튼) */
  loginProvider: SocialProvider | null;
  /** 새로 가입했지만 약관·온보딩을 아직 끝내지 않은 회원 ID. 다시 로그인하면 이어서 하게 한다 */
  demoState: DemoState;
  theme: Theme;
  fontScale: FontScale;
  feedback: Record<string, 'up' | 'down'>;
  region: string;
  /** 가입을 막 마쳐 홈에서 튜토리얼을 보여줄 차례 */
  tutorialPending: boolean;
  /** 엄마 안부 전화 설정. 서버 설정과 맞추며(settings-sync) 화면은 이 값을 바로 읽는다 */
  checkIn: CheckInSetting;
  /** 엄빠 탭에서 대화 중인 내가 만든 AI 엄마. 없으면 null */
  personaId: number | null;
  /** 내가 받은 맞춤 가이드 ID. 서버에 목록이 없어 기기에 기록한다(최신순) */
  myGuideIds: number[];
  perms: Record<PermKey, Perm>;
  /** 부모(데모: 아빠) 음성 클로닝 상태 (AI-05) */

  finishOnboarding: (style: StyleId, areas: string[]) => void;
  setStyle: (s: StyleId) => void;
  set: (p: Partial<Store>) => void;
  toggleConsent: (k: keyof Store['consents']) => void;
  /** 자녀: 받은 답장을 가족 노하우로 저장해 달라고 요청 */
  /** 답한 부모: 저장 요청에 동의 */
  showToast: (t: string) => void;
  setDemoState: (d: DemoState) => void;
  setFeedback: (id: string, v: 'up' | 'down' | null) => void;
  reset: () => void;
  clearAccount: () => void;
  addMyGuide: (id: number) => void;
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
    share: true,
  },
  toast: null as string | null,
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
  perms: { mic: 'ask', calendar: 'granted', push: 'ask' } as Record<PermKey, Perm>,
});

/** 더는 쓰지 않아 저장소에서 지우는 옛 키 */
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
        set({ onboarded: true, style, helpAreas, tutorialPending: true }),
      setStyle: (style) => set({ style }),
      set: (p) => set(p),
      toggleConsent: (k) => set((s) => ({ consents: { ...s.consents, [k]: !s.consents[k] } })),
      showToast: (t) => {
        clearTimeout(toastTimer);
        set({ toast: t });
        toastTimer = setTimeout(() => get().toast === t && set({ toast: null }), 2200);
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
      setPerm: (k, v) => set((s) => ({ perms: { ...s.perms, [k]: v } })),
    }),
    {
      name: 'ummawatda-demo',
      storage: createJSONStorage(() => AsyncStorage),
      version: 16,
      partialize: ({ toast: _t, demoState: _d, ...rest }) => rest,
      // v2: 목데이터 이름 변경 — 저장된 글·대화를 새 시드로 교체(온보딩 상태는 유지)
      // v3: 기획서 18개 기능에 맞춤 — 통화·카메라 권한 제거, 가족 노하우 저장 요청 상태 추가
      // v4: 휴대폰 번호 가입 → 소셜 로그인 (phone 제거)
      // v5: AI 채팅을 서버로 옮김 (chat 제거)
      // v6: 동의에 부모 AI 클론(clone) 추가
      // v7: 하루 최대 잔소리 횟수(nagMax) 제거 — 서버가 강도로 정한다
      // v8: 클론 인터뷰 진행도(interviewDone)·끄기(cloneOff) 제거 — 서버 클론 상태를 쓴다
      // v9: 서버로 옮긴 목데이터(장보기·팁·질문·가족·루틴·브리핑 상태) 제거
      // v10: 공유 글(posts) 제거 — 서버 공유 글을 쓴다
      // v11: 알림 읽음(readNotis) 제거 — 서버 알림함의 읽음 상태를 쓴다
      // v12: 온보딩 이어하기(pendingOnboarding) 제거 — 서버의 온보딩 완료 시각을 쓴다
      // v13: 부모 음성 등록 여부(parentVoice) 제거 — 서버의 음색 등록 상태를 쓴다
      // v14: 음성 기록·보관·목소리 선택(voiceLogs·voiceKeep·ttsVoice) 제거 — 서버는 음성을 저장하지 않는다
      // v15: 내가 쓴 팁에 들어 있던 예시 3개(mt1~mt3) 제거
      // v16: 내가 쓴 팁(myTips) 제거 — 서버의 내가 쓴 팁 목록을 쓴다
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
          loginProvider: o.loginProvider ?? null,
        } as Store;
      },
    },
  ),
);
