import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { login as kakaoLogin, logout as kakaoLogout } from '@react-native-seoul/kakao-login';

import { tr } from '@/shared/lib/i18n';

import type { OAuthLoginBody } from '../api/auth';
import { messages } from './messages';

export type SocialProvider = 'kakao' | 'google' | 'apple';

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
    throw new LoginUnavailable(tr(messages).appleUnavailable);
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

export async function signOutProvider(provider: SocialProvider | null) {
  try {
    if (provider === 'google') await GoogleSignin.signOut();
    if (provider === 'kakao') await kakaoLogout();
  } catch {}
}
