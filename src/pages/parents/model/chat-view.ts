import type {
  AskParentSuggestion,
  ChatAction,
  ChatMessage,
  ChatSource,
  FamilySource,
  FamilySourceCategory,
  PendingQuestion,
  SuggestedTask,
} from '@/entities/ai-chat';
import type { Source } from '@/entities/demo';
import { tr } from '@/shared/lib/i18n';

import { messages as text } from './messages';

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
      actions: ChatAction[];
      safety: boolean;
    }
  | { kind: 'failed'; key: string; pendingKey: string; reason: string };

const HEALTH =
  /아파|아프|열 나|열나|어지러|숨|다쳤|피가|응급|가슴|약 먹|토해|\b(hurts?|hurting|pain|painful|fever|dizzy|faint|fainted|breathe|breathing|bleed|bleeding|injury|injured|emergency|chest|vomit|vomiting|threw up|overdose|medicine|medication)\b|痛|熱が|めまい|息が|呼吸|怪我|けが|血が|出血|救急|胸|吐|薬/i;

const verified = (date?: string | null) =>
  date && date.length >= 7 ? `${date.slice(2, 4)}.${date.slice(5, 7)}` : undefined;

const SOURCE_TYPE = { COMMON: 'common', FAMILY: 'family', WEB: 'web' } as const;

const fromSource = (s: ChatSource, i: number): SourceView => ({
  key: `s${i}`,
  source: {
    type: SOURCE_TYPE[s.origin] ?? 'common',
    label: s.name || s.title,
    checked: verified(s.lastVerifiedAt),
  },
  url: s.url || undefined,
});

const fromFamily = (list: FamilySource[]): SourceView[] => {
  const t = tr(text);
  const label: Record<FamilySourceCategory, string> = t.family;
  return [...new Set(list.map((f) => f.category))].map((c) => ({
    key: `f${c}`,
    source: { type: 'family', label: t.familyKnowhow(label[c]) },
  }));
};

export function toChatViews(messages: ChatMessage[], pending: PendingQuestion[]): ChatView[] {
  const views: ChatView[] = [];
  let lastQuestion = '';
  let asked = 0;
  for (const m of messages) {
    if (m.role === 'USER') {
      lastQuestion = m.content;
      views.push({ kind: 'me', key: `u${asked++}`, text: m.content });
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
      actions: m.actions ?? [],
      safety: HEALTH.test(lastQuestion),
    });
  }
  for (const p of pending) {
    views.push({ kind: 'me', key: `u${asked++}`, text: p.question });
    if (p.error)
      views.push({ kind: 'failed', key: `${p.key}e`, pendingKey: p.key, reason: p.error });
  }
  return views;
}
