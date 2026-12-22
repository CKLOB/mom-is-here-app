import type {
  AskParentSuggestion,
  ChatMessage,
  ChatSource,
  FamilySource,
  FamilySourceCategory,
  PendingQuestion,
  SuggestedTask,
} from '@/entities/ai-chat';
import type { Source } from '@/entities/demo';

export type SourceView = { key: string; source: Source; url?: string };

export type ChatView =
  | { kind: 'me'; key: string; text: string }
  | {
      kind: 'ai';
      key: string;
      messageId: number;
      text: string;
      sources: SourceView[];
      tasks: SuggestedTask[];
      askParent?: AskParentSuggestion | null;
      safety: boolean;
    }
  | { kind: 'failed'; key: string; pendingKey: string; reason: string };

const FAMILY_LABEL: Record<FamilySourceCategory, string> = {
  LIFESTYLE: '생활 습관',
  ADVICE: '조언',
  EXPRESSION: '말투',
};

const HEALTH = /아파|아프|열 나|열나|어지러|숨|다쳤|피가|응급|가슴|약 먹|토해/;

const verified = (date?: string | null) =>
  date && date.length >= 7 ? `${date.slice(2, 4)}.${date.slice(5, 7)}` : undefined;

const fromSource = (s: ChatSource, i: number): SourceView => ({
  key: `s${i}`,
  source: {
    type: s.origin === 'FAMILY' ? 'family' : 'common',
    label: s.name || s.title,
    checked: verified(s.lastVerifiedAt),
  },
  url: s.url || undefined,
});

const fromFamily = (list: FamilySource[]): SourceView[] =>
  [...new Set(list.map((f) => f.category))].map((c) => ({
    key: `f${c}`,
    source: { type: 'family', label: `가족 노하우 · ${FAMILY_LABEL[c]}` },
  }));

export function toChatViews(messages: ChatMessage[], pending: PendingQuestion[]): ChatView[] {
  const views: ChatView[] = [];
  let lastQuestion = '';
  for (const m of messages) {
    if (m.role === 'USER') {
      lastQuestion = m.content;
      views.push({ kind: 'me', key: `m${m.id}`, text: m.content });
      continue;
    }
    views.push({
      kind: 'ai',
      key: `m${m.id}`,
      messageId: m.id,
      text: m.content,
      sources: [...m.sources.map(fromSource), ...fromFamily(m.familySources)],
      tasks: m.suggestedTasks,
      askParent: m.askParent,
      safety: HEALTH.test(lastQuestion),
    });
  }
  for (const p of pending) {
    views.push({ kind: 'me', key: `${p.key}q`, text: p.question });
    if (p.error)
      views.push({ kind: 'failed', key: `${p.key}e`, pendingKey: p.key, reason: p.error });
  }
  return views;
}
