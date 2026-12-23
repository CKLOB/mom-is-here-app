import { getLang } from '@/shared/lib/i18n';

import { clearTokens, getTokens, setTokens, type Tokens } from './token-store';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type RequestInit = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
};

type Options = {
  baseUrl: string;
  onSessionExpired?: () => void;
  fetchImpl?: typeof fetch;
};

export function createApiClient({ baseUrl, onSessionExpired, fetchImpl = fetch }: Options) {
  const url = (path: string) => baseUrl.replace(/\/+$/, '') + path;

  async function send(path: string, init: RequestInit, accessToken: string | null) {
    const form = typeof FormData !== 'undefined' && init.body instanceof FormData;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': getLang(),
    };
    if (init.body !== undefined && !form) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetchImpl(url(path), {
      method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
      headers,
      body:
        init.body === undefined
          ? undefined
          : form
            ? (init.body as FormData)
            : JSON.stringify(init.body),
      signal: init.signal,
    });
  }

  let refreshing: Promise<Tokens | null> | null = null;
  function refresh(): Promise<Tokens | null> {
    refreshing ??= (async () => {
      const current = await getTokens();
      if (!current) return null;
      try {
        const res = await send(
          '/v1/auth/token/reissue',
          { method: 'POST', body: { refreshToken: current.refreshToken } },
          null,
        );
        // 서버가 잠깐 안 될 때(5xx·429)는 refresh token이 아직 유효할 수 있어 로그인을 유지한다
        if (res.status >= 500 || res.status === 429) return null;
        if (!res.ok) throw new ApiError(res.status, 'reissue failed');
        const next = (await res.json()) as Tokens;
        await setTokens(next);
        return next;
      } catch (e) {
        if (e instanceof ApiError) {
          await clearTokens();
          onSessionExpired?.();
        }
        return null;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  async function toError(res: Response) {
    let message = res.statusText;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {}
    if (__DEV__) console.warn(`[api] ${res.status} ${res.url} ${message}`);
    return new ApiError(res.status, message);
  }

  async function requestRaw(path: string, init: RequestInit = {}): Promise<Response> {
    const useAuth = init.auth !== false;
    let res = await send(path, init, useAuth ? ((await getTokens())?.accessToken ?? null) : null);

    if (res.status === 401 && useAuth) {
      const next = await refresh();
      if (next) res = await send(path, init, next.accessToken);
    }
    if (!res.ok) throw await toError(res);
    return res;
  }

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await requestRaw(path, init);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  return { request, requestRaw, url };
}

export type ApiClient = ReturnType<typeof createApiClient>;
