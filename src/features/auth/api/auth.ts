import { request, type Tokens } from '@/shared/api';

export type OAuthProvider = 'GOOGLE' | 'KAKAO' | 'APPLE';

export type OAuthLoginBody = {
  provider: OAuthProvider;
  idToken: string;
  nonce?: string;
  nickname?: string;
  authorizationCode?: string;
};

export type OAuthLoginResponse = Tokens & {
  newMember: boolean;
  onboardingCompletedAt: string | null;
};

export const loginWithOAuth = (body: OAuthLoginBody) =>
  request<OAuthLoginResponse>('/v1/auth/oauth/login', { method: 'POST', body, auth: false });

export const logoutFromServer = () => request<void>('/v1/auth/logout', { method: 'POST' });

export const deleteMember = () => request<void>('/v1/members/me', { method: 'DELETE' });
