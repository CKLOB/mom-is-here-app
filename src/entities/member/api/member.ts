import { request } from '@/shared/api';

export type MemberProfile = {
  id: number;
  email: string | null;
  nickname: string;
  /** 연결된 가족에게 보이는 이름 */
  displayName: string;
  createdAt: string;
  /** null이면 온보딩을 아직 마치지 않았다 */
  onboardingCompletedAt: string | null;
};

export const fetchMyProfile = () => request<MemberProfile>('/v1/members/me');

export const updateMyDisplayName = (displayName: string) =>
  request<MemberProfile>('/v1/members/me', { method: 'PATCH', body: { displayName } });

/** 온보딩을 마쳤다고 서버에 기록한다. 여러 번 불러도 같다 */
export const completeOnboarding = () =>
  request<MemberProfile>('/v1/members/me/onboarding/complete', { method: 'POST' });
