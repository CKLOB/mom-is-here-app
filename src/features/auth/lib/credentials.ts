import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { login as kakaoLogin, logout as kakaoLogout } from '@react-native-seoul/kakao-login';

import type { OAuthLoginBody } from '../api/auth';

export type SocialProvider = 'kakao' | 'google' | 'apple';

/** 사용자가 로그인 창을 닫았다. 오류로 안내하지 않는다 */
export class LoginCancelled extends Error {
  constructor(readonly original?: unknown) {
    super('login cancelled');
  }
}

export class LoginUnavailable extends Error {}

const isCancel = (e: unknown) => {
  const code = String((e as { code?: unknown })?.code ?? '');
  const msg = String((e as { message?: unknown })?.message ?? '');
  return /CANCEL/i.test(code) || /cancel/i.test(msg);
};

type Credential = Omit<OAuthLoginBody, 'provider'>;

async function apple(): Promise<Credential> {
  if (!(await AppleAuthentication.isAvailableAsync()))
    throw new LoginUnavailable('이 기기에서는 Apple 로그인을 쓸 수 없어요.');
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  try {
    const r = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    });
    if (!r.identityToken) throw new Error('Apple ID 토큰이 없어요.');
    const name = [r.fullName?.familyName, r.fullName?.givenName].filter(Boolean).join('');
    return {
      idToken: r.identityToken,
      nonce,
      authorizationCode: r.authorizationCode ?? undefined,
      nickname: name || undefined,
    };
  } catch (e) {
    throw isCancel(e) ? new LoginCancelled() : e;
  }
}

let googleConfigured = false;
async function google(): Promise<Credential> {
  if (!googleConfigured) {
    // webClientId를 주면 ID 토큰의 aud가 웹 클라이언트 ID가 된다. server가 세 클라이언트 ID를 모두 받는다
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    });
    googleConfigured = true;
  }
  try {
    await GoogleSignin.hasPlayServices();
    const r = await GoogleSignin.signIn();
    if (r.type === 'cancelled') throw new LoginCancelled();
    if (!r.data.idToken) throw new Error('Google ID 토큰이 없어요.');
    return { idToken: r.data.idToken, nickname: r.data.user.name ?? undefined };
  } catch (e) {
    throw e instanceof LoginCancelled || !isCancel(e) ? e : new LoginCancelled();
  }
}

async function kakao(): Promise<Credential> {
  try {
    const r = await kakaoLogin();
    // 카카오 개발자 콘솔에서 OpenID Connect를 켜야 idToken이 온다
    if (!r.idToken)
      throw new Error('카카오 ID 토큰이 없어요. OpenID Connect 설정을 확인해 주세요.');
    return { idToken: r.idToken };
  } catch (e) {
    throw isCancel(e) ? new LoginCancelled(e) : e;
  }
}

export async function getCredential(provider: SocialProvider): Promise<OAuthLoginBody> {
  const body =
    provider === 'apple' ? await apple() : provider === 'google' ? await google() : await kakao();
  return { provider: provider.toUpperCase() as OAuthLoginBody['provider'], ...body };
}

/** 공급자 SDK 쪽 로그인 상태도 끊는다. 실패해도 앱 로그아웃은 막지 않는다 */
export async function signOutProvider(provider: SocialProvider | null) {
  try {
    if (provider === 'google') await GoogleSignin.signOut();
    if (provider === 'kakao') await kakaoLogout();
  } catch {}
}
