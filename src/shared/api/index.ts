import { createApiClient } from './client';
import { getTokens } from './token-store';

export { ApiError, createApiClient, type ApiClient, type RequestInit } from './client';
export { isTransientError, retryTransient } from './retry';
export { clearTokens, getTokens, setTokens, type Tokens } from './token-store';

let onSessionExpired: (() => void) | undefined;

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

const baseUrl = process.env.EXPO_PUBLIC_API_URL;

const client = createApiClient({
  baseUrl: baseUrl ?? '',
  onSessionExpired: () => onSessionExpired?.(),
});

export const request: typeof client.request = (path, init) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.request(path, init);
};

export const requestRaw: typeof client.requestRaw = (path, init) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.requestRaw(path, init);
};

export const apiUrl = (path: string) => {
  if (!baseUrl) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요.');
  return client.url(path);
};

export async function authHeaders(): Promise<Record<string, string>> {
  const token = (await getTokens())?.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
