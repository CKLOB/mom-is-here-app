import { request } from '@/shared/api';

export type MemberProfile = {
  id: number;
  email: string | null;
  nickname: string;
  displayName: string;
  createdAt: string;
  onboardingCompletedAt: string | null;
};

export const fetchMyProfile = () => request<MemberProfile>('/v1/members/me');

export const updateMyDisplayName = (displayName: string) =>
  request<MemberProfile>('/v1/members/me', { method: 'PATCH', body: { displayName } });

export const completeOnboarding = () =>
  request<MemberProfile>('/v1/members/me/onboarding/complete', { method: 'POST' });
