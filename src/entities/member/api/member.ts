import { request } from '@/shared/api';
import type { Lang } from '@/shared/lib/i18n';

/** 서버는 이 언어로 푸시·브리핑·AI 통화를 만든다. */
export type MemberLanguage = 'KO' | 'EN' | 'JA';

const TO_MEMBER_LANGUAGE: Record<Lang, MemberLanguage> = { ko: 'KO', en: 'EN', ja: 'JA' };
export const toMemberLanguage = (lang: Lang) => TO_MEMBER_LANGUAGE[lang];

export type MemberProfile = {
  id: number;
  email: string | null;
  nickname: string;
  displayName: string;
  language: MemberLanguage;
  createdAt: string;
  onboardingCompletedAt: string | null;
};

export const fetchMyProfile = () => request<MemberProfile>('/v1/members/me');

export const updateMyDisplayName = (displayName: string) =>
  request<MemberProfile>('/v1/members/me', { method: 'PATCH', body: { displayName } });

export const updateMyLanguage = (language: MemberLanguage) =>
  request<MemberProfile>('/v1/members/me', { method: 'PATCH', body: { language } });

export const completeOnboarding = () =>
  request<MemberProfile>('/v1/members/me/onboarding/complete', { method: 'POST' });
