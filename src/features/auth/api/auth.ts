import { request, type Tokens } from '@/shared/api';

export type OAuthProvider = 'GOOGLE' | 'KAKAO' | 'APPLE';

export type OAuthLoginBody = {
  provider: OAuthProvider;
  idToken: string;
  /** 앱이 만든 원문 nonce. 공급자에는 SHA-256 hex로 넘겼다 */
  nonce?: string;
  nickname?: string;
  /** Apple만 */
  authorizationCode?: string;
};

/** onboardingCompletedAt이 null이면 약관 동의와 온보딩을 거쳐야 한다 */
export type OAuthLoginResponse = Tokens & {
  newMember: boolean;
  onboardingCompletedAt: string | null;
};

export const loginWithOAuth = (body: OAuthLoginBody) =>
  request<OAuthLoginResponse>('/v1/auth/oauth/login', { method: 'POST', body, auth: false });

export const logoutFromServer = () => request<void>('/v1/auth/logout', { method: 'POST' });

export const deleteMember = () => request<void>('/v1/members/me', { method: 'DELETE' });
