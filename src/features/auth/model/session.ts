import { toMemberLanguage, updateMyLanguage } from '@/entities/member';
import { clearTokens, setTokens } from '@/shared/api';
import { getLang } from '@/shared/lib/i18n';

import { deleteMember, loginWithOAuth, logoutFromServer } from '../api/auth';
import { getCredential, signOutProvider, type SocialProvider } from '../lib/credentials';

export type Reauth = { provider: 'GOOGLE' | 'KAKAO' | 'APPLE'; idToken: string };

export async function signIn(
  provider: SocialProvider,
): Promise<{ newMember: boolean; onboarded: boolean }> {
  const credential = await getCredential(provider);
  const { accessToken, refreshToken, newMember, onboardingCompletedAt } =
    await loginWithOAuth(credential);
  await setTokens({ accessToken, refreshToken });
  // 푸시·AI 통화를 앱 언어로 받게 한다. 실패해도 로그인은 막지 않는다. 로그인한 뒤에는 useSettingsSync가 맞춘다.
  updateMyLanguage(toMemberLanguage(getLang())).catch(() => {});
  return { newMember, onboarded: onboardingCompletedAt != null };
}

export async function signOut(provider: SocialProvider | null) {
  await logoutFromServer().catch(() => {});
  await clearTokens();
  await signOutProvider(provider);
}

export async function deleteAccount(provider: SocialProvider | null) {
  await deleteMember();
  await clearTokens();
  await signOutProvider(provider);
}

export async function reauthenticate(provider: SocialProvider): Promise<Reauth> {
  if (provider === 'google') await signOutProvider('google');
  const { provider: p, idToken } = await getCredential(provider);
  return { provider: p, idToken };
}
