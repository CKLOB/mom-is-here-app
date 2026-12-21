import { request } from '@/shared/api';

/** USER: 사용자 질문, ASSISTANT: AI 답변 */
export type ChatRole = 'USER' | 'ASSISTANT';

/** 답변 근거로 쓴 생활 정보 출처 */
export type ChatSource = {
  title: string;
  name: string;
  url: string;
  /** 출처 내용을 마지막으로 확인한 날 (yyyy-MM-dd) */
  lastVerifiedAt?: string | null;
  origin: 'COMMON' | 'FAMILY';
};

export type FamilySourceCategory = 'LIFESTYLE' | 'ADVICE' | 'EXPRESSION';

/** 답변 근거로 쓴 가족 노하우. 부모가 실제로 한 말은 quote뿐이다 */
export type FamilySource = { category: FamilySourceCategory; quote: string };

/** 답변에서 뽑은 할 일 후보. 서버에 저장되지 않으며 사용자가 확인한 것만 루틴으로 등록한다 */
export type SuggestedTask = { title: string; dueHint?: string | null };

/** 부모에게 직접 물어보자는 AI 제안 */
export type AskParentSuggestion = { question: string; reason: string };

export type ChatMessage = {
  id: number;
  conversationId: number;
  role: ChatRole;
  content: string;
  sources: ChatSource[];
  familySources: FamilySource[];
  suggestedTasks: SuggestedTask[];
  askParent?: AskParentSuggestion | null;
  createdAt: string;
};

export type SendChatBody = {
  /** 1000자까지 */
  question: string;
  /** 답할 부모 클론. 없거나 활성 상태가 아니면 기본 AI가 답한다 */
  cloneId?: number;
  /** 내가 만든 AI 엄마. 서버가 말투를 이 엄마 기준으로 바꾼다 */
  personaId?: number;
};

/** AI 답변은 오래 걸릴 수 있어 일반 요청과 따로 제한 시간을 둔다 */
export const AI_TIMEOUT_MS = 60_000;

async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  try {
    return await run(ctrl.signal);
  } finally {
    clearTimeout(timer);
  }
}

/** 새 대화로 질문한다. 돌아온 AI 답변의 conversationId로 이어서 질문한다 */
export const startConversation = (body: SendChatBody) =>
  withTimeout((signal) =>
    request<ChatMessage>('/v1/ai-conversations', { method: 'POST', body, signal }),
  );

/** 이어서 질문한다. 이전 메시지를 맥락으로 AI 답변을 돌려준다 */
export const sendMessage = (conversationId: number, body: SendChatBody) =>
  withTimeout((signal) =>
    request<ChatMessage>(`/v1/ai-conversations/${conversationId}/messages`, {
      method: 'POST',
      body,
      signal,
    }),
  );

/** 질문과 답변을 시간순으로 */
export const fetchMessages = (conversationId: number) =>
  request<ChatMessage[]>(`/v1/ai-conversations/${conversationId}/messages`);

/** 지난 대화 한 줄. 90일이 지난 대화는 오지 않는다 */
export type ConversationSummary = {
  conversationId: number;
  /** 첫 질문 앞부분 */
  title: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  /** 부모 클론이 답한 대화면 그 클론. 기본 엄빠 대화이거나 클론이 해제됐으면 null */
  cloneId: number | null;
};

export type ConversationPage = {
  items: ConversationSummary[];
  nextCursor: string | null;
  hasNext: boolean;
};

export const fetchConversations = (cursor?: string) =>
  request<ConversationPage>(
    `/v1/ai-conversations?size=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
  );

export const deleteConversation = (conversationId: number) =>
  request<void>(`/v1/ai-conversations/${conversationId}`, { method: 'DELETE' });
