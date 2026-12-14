import { createApiClient } from './client';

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
