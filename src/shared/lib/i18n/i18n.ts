import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const LANGS = ['ko', 'en', 'ja'] as const;
export type Lang = (typeof LANGS)[number];
export type LangPreference = 'system' | Lang;

const FALLBACK: Lang = 'en';

const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

export function deviceLang(): Lang {
  for (const l of getLocales()) if (isLang(l.languageCode)) return l.languageCode;
  return FALLBACK;
}

const resolve = (p: LangPreference): Lang => (p === 'system' ? deviceLang() : p);

type LangStore = {
  preference: LangPreference;
  lang: Lang;
  setPreference: (p: LangPreference) => void;
  refresh: () => void;
};

export const useLangStore = create<LangStore>()(
  persist(
    (set, get) => ({
      preference: 'system',
      lang: deviceLang(),
      setPreference: (preference) => set({ preference, lang: resolve(preference) }),
      refresh: () => {
        const lang = resolve(get().preference);
        if (lang !== get().lang) set({ lang });
      },
    }),
    {
      name: 'lang',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ preference: s.preference }),
      onRehydrateStorage: () => (s) => s?.refresh(),
    },
  ),
);

AppState.addEventListener('change', (state) => {
  if (state === 'active') useLangStore.getState().refresh();
});

export const getLang = (): Lang => useLangStore.getState().lang;
export const useLang = (): Lang => useLangStore((s) => s.lang);

export type MessageShape<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { readonly [K in keyof T]: MessageShape<T[K]> };

export type Messages<T> = { ko: T; en: MessageShape<T>; ja: MessageShape<T> };

export function defineMessages<const T>(m: Messages<T>): Messages<T> {
  return m;
}

export function useT<T>(m: Messages<T>): MessageShape<T> {
  return m[useLang()] as MessageShape<T>;
}

export function tr<T>(m: Messages<T>): MessageShape<T> {
  return m[getLang()] as MessageShape<T>;
}
