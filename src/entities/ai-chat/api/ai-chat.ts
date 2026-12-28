import { request } from '@/shared/api';

export type ChatRole = 'USER' | 'ASSISTANT';

export type ChatSource = {
  title: string;
  name: string;
  url: string;
  lastVerifiedAt?: string | null;
  origin: 'COMMON' | 'FAMILY' | 'WEB';
};

export type FamilySourceCategory = 'LIFESTYLE' | 'ADVICE' | 'EXPRESSION';

export type FamilySource = { category: FamilySourceCategory; quote: string };

export type SuggestedTask = { title: string; dueHint?: string | null };

export type AskParentSuggestion = { question: string; reason: string };

export type ChatActionStatus =
  | 'DONE'
  | 'NEEDS_CONFIRM'
  | 'WAITING_DEVICE'
  | 'AMBIGUOUS'
  | 'NOT_FOUND'
  | 'INVALID'
  | 'NOT_ALLOWED'
  | 'FAILED';

export type ChatAction = {
  kind: string;
  status: ChatActionStatus | (string & {});
  text: string;
  actionId?: number | null;
  undoable?: boolean;
  candidates?: string[];
  device?: unknown;
  deepLink?: string | null;
};

export type DeviceFailReason =
  | 'CONTACT_NOT_FOUND'
  | 'NUMBER_BLOCKED'
  | 'NO_SIM'
  | 'APP_NOT_INSTALLED'
  | 'ALARM_NOT_FOUND'
  | 'MANY_ALARMS'
  | 'STORE_NOT_FOUND'
  | 'MENU_NOT_FOUND'
  | 'SOLD_OUT'
  | 'OPTION_REQUIRED'
  | 'OTHER_STORE_IN_CART'
  | 'STOPPED';

export type DeviceReport =
  | { result: 'SUCCESS'; phoneNumber?: string }
  | { result: 'REJECTED' | 'NO_PERMISSION' | 'UNKNOWN' }
  | { result: 'FAILED'; reason?: DeviceFailReason };

export type ChatActionCommand = 'undo' | 'confirm' | 'cancel';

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
  actions?: ChatAction[];
};

export type SendChatBody = {
  question: string;
  cloneId?: number;
  personaId?: number;
  requestId?: string;
  deviceCapabilities?: string[];
  wakeUpProposalId?: number;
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

export const runChatAction = (actionId: number, command: ChatActionCommand) =>
  request<ChatAction>(`/v1/ai-actions/${actionId}/${command}`, { method: 'POST' });

export const reportDeviceResult = (actionId: number, body: DeviceReport) =>
  request<ChatAction>(`/v1/ai-actions/${actionId}/device-result`, { method: 'POST', body });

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
