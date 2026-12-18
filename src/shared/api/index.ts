import { createApiClient } from './client';
import { getTokens } from './token-store';

export { ApiError, createApiClient, type ApiClient, type RequestInit } from './client';
export { clearTokens, getTokens, setTokens, type Tokens } from './token-store';

let onSessionExpired: (() => void) | undefined;

/** 세션이 끝났을 때 불릴 핸들러 등록 (로그인 화면으로 이동 등) */
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

const baseUrl = process.env.EXPO_PUBLIC_API_URL;

const client = createApiClient({
  baseUrl: baseUrl ?? '',
  onSessionExpired: () => onSessionExpired?.(),
});

/** 앱 전역 API 요청 함수. EXPO_PUBLIC_API_URL이 없으면 호출 시 오류 */
export const request: typeof client.request = (path, init) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.request(path, init);
};

/** JSON이 아닌 본문(음성 등)을 받는 요청. 인증과 재발급은 request와 같다 */
export const requestRaw: typeof client.requestRaw = (path, init) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.requestRaw(path, init);
};

/** 서버 주소를 붙인 전체 URL. 이미지처럼 fetch 밖에서 직접 불러올 때 쓴다 */
export const apiUrl = (path: string) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.url(path);
};

/** 직접 불러오는 요청(이미지 등)에 붙일 인증 헤더 */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = (await getTokens())?.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
