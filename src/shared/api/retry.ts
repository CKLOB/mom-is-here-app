import { ApiError } from './client';

/** 다시 보내면 나을 수 있는 실패: 네트워크 오류, 5xx(배포 중 502 등), 429 */
export const isTransientError = (e: unknown) =>
  e instanceof ApiError ? e.status >= 500 || e.status === 429 : e instanceof TypeError;

/**
 * 같은 요청을 다시 보내도 결과가 같은 저장(PUT)에 쓰는 react-query 재시도 옵션.
 * 서버 배포 중 잠깐 나는 502를 가리려고 2초·6초 뒤 두 번까지 다시 보낸다.
 */
export const retryTransient = {
  retry: (failureCount: number, error: unknown) => failureCount < 2 && isTransientError(error),
  retryDelay: (attempt: number) => 2000 * 3 ** attempt,
};
