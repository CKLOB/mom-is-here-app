import { clearTokens, getTokens, setTokens, type Tokens } from './token-store';

/** server 오류 본문 (ErrorResDto) */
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
  /** JSON으로 보낸다. FormData면 multipart로 그대로 보낸다 */
  body?: unknown;
  /** false면 Authorization 헤더를 붙이지 않는다 (로그인 등) */
  auth?: boolean;
  signal?: AbortSignal;
};

type Options = {
  baseUrl: string;
  /** 재발급까지 실패해 로그인이 필요해질 때 (로그인 화면으로 보내기) */
  onSessionExpired?: () => void;
  fetchImpl?: typeof fetch;
};

export function createApiClient({ baseUrl, onSessionExpired, fetchImpl = fetch }: Options) {
  const url = (path: string) => baseUrl.replace(/\/+$/, '') + path;

  async function send(path: string, init: RequestInit, accessToken: string | null) {
    const form = typeof FormData !== 'undefined' && init.body instanceof FormData;
    const headers: Record<string, string> = { Accept: 'application/json' };
    // multipart는 boundary를 fetch가 붙이므로 Content-Type을 직접 넣지 않는다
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

  // refreshToken은 재발급마다 바뀌므로 동시에 여러 번 부르면 뒤의 것이 무효가 된다. 한 번만 부른다.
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
        if (!res.ok) throw new ApiError(res.status, 'reissue failed');
        const next = (await res.json()) as Tokens;
        await setTokens(next);
        return next;
      } catch (e) {
        // 거절당했을 때만 세션을 끝낸다. 네트워크 오류면 토큰을 남겨 다음에 다시 시도한다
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
    // 개발 중에는 실패한 요청의 주소와 상태를 Metro에서 볼 수 있게 한다 (화면에는 일반 문구만 나오는 곳이 많다)
    if (__DEV__) console.warn(`[api] ${res.status} ${res.url} ${message}`);
    return new ApiError(res.status, message);
  }

  /** 인증 · 재발급을 거친 원본 응답. 음성 같은 JSON이 아닌 본문을 받을 때 쓴다. 실패하면 던진다 */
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
