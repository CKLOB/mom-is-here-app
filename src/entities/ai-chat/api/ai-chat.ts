import { request } from '@/shared/api';

export type ChatRole = 'USER' | 'ASSISTANT';

export type ChatSource = {
  title: string;
  name: string;
  url: string;
  lastVerifiedAt?: string | null;
  origin: 'COMMON' | 'FAMILY';
};

export type FamilySourceCategory = 'LIFESTYLE' | 'ADVICE' | 'EXPRESSION';

export type FamilySource = { category: FamilySourceCategory; quote: string };

export type SuggestedTask = { title: string; dueHint?: string | null };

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
  personaId?: number | null;
  createdAt: string;
};

export type SendChatBody = {
  question: string;
  cloneId?: number;
  personaId?: number;
};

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

export const startConversation = (body: SendChatBody) =>
  withTimeout((signal) =>
    request<ChatMessage>('/v1/ai-conversations', { method: 'POST', body, signal }),
  );

export const sendMessage = (conversationId: number, body: SendChatBody) =>
  withTimeout((signal) =>
    request<ChatMessage>(`/v1/ai-conversations/${conversationId}/messages`, {
      method: 'POST',
      body,
      signal,
    }),
  );

export const fetchMessages = (conversationId: number) =>
  request<ChatMessage[]>(`/v1/ai-conversations/${conversationId}/messages`);

export type ConversationSummary = {
  conversationId: number;
  title: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  cloneId: number | null;
  personaId?: number | null;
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
