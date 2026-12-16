import { ApiError } from '@/shared/api';

/** 답을 못 받았을 때 말풍선에 보여 줄 이유. 질문은 그대로 남아 다시 보낼 수 있다 */
export function chatErrorMessage(e: unknown): string {
  if (e instanceof Error && e.name === 'AbortError')
    return '답이 너무 오래 걸려서 멈췄어요. 잠시 뒤에 다시 물어봐 주세요.';
  if (e instanceof ApiError) {
    if (e.status === 408 || e.status === 504)
      return '답이 너무 오래 걸려서 멈췄어요. 잠시 뒤에 다시 물어봐 주세요.';
    if (e.status === 429) return '질문이 몰려서 잠깐 쉬어야 해요. 조금 뒤에 다시 물어봐 주세요.';
    if (e.status >= 500) return 'AI가 지금 답하기 어려워요. 잠시 뒤에 다시 시도해 주세요.';
    // 4xx는 서버가 이유를 알려 준다 (글자 수 초과 등)
    return e.message || '질문을 보내지 못했어요.';
  }
  return '연결이 잠깐 끊겼어요. 질문은 그대로 있어요.';
}
