import { clearTokens, setTokens } from '@/shared/api';

import { deleteMember, loginWithOAuth, logoutFromServer } from '../api/auth';
import { getCredential, signOutProvider, type SocialProvider } from '../lib/credentials';

/** access token(JWT)의 sub = 회원 ID. 읽지 못하면 null */
function memberIdOf(accessToken: string): string | null {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const sub = JSON.parse(atob(payload)).sub;
    return sub ? String(sub) : null;
  } catch {
    return null;
  }
}

/** 공급자 SDK 로그인 → server 로그인 → 토큰 저장. newMember면 약관 동의와 온보딩으로 보낸다. memberId는 가입을 중간에 나갔는지 알아보는 데 쓴다 */
export async function signIn(
  provider: SocialProvider,
): Promise<{ newMember: boolean; memberId: string | null }> {
  const credential = await getCredential(provider);
  const { accessToken, refreshToken, newMember } = await loginWithOAuth(credential);
  await setTokens({ accessToken, refreshToken });
  return { newMember, memberId: memberIdOf(accessToken) };
}

/** server 로그아웃은 실패해도(오프라인 등) 이 기기의 토큰은 지운다 */
export async function signOut(provider: SocialProvider | null) {
  await logoutFromServer().catch(() => {});
  await clearTokens();
  await signOutProvider(provider);
}

/** 서버에서 회원을 지우고(실패하면 던진다) 이 기기의 토큰과 공급자 로그인도 지운다 */
export async function deleteAccount(provider: SocialProvider | null) {
  await deleteMember();
  await clearTokens();
  await signOutProvider(provider);
}
