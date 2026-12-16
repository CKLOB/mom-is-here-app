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

/** 출처 태그 하나. 공통 출처는 누르면 원문을 연다 */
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
      /** 건강·응급 질문에 대한 답이면 전문가 안내를 붙인다 */
      safety: boolean;
    }
  | { kind: 'failed'; key: string; pendingKey: string; reason: string };

const FAMILY_LABEL: Record<FamilySourceCategory, string> = {
  LIFESTYLE: '생활 습관',
  ADVICE: '조언',
  EXPRESSION: '말투',
};

const HEALTH = /아파|아프|열 나|열나|어지러|숨|다쳤|피가|응급|가슴|약 먹|토해/;

/** yyyy-MM-dd → 'yy.MM' (출처 태그의 '· 26.11 확인') */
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

// 같은 분류의 가족 노하우는 태그 하나로 묶는다 (부모가 한 말은 본문에 이미 인용돼 있다)
const fromFamily = (list: FamilySource[]): SourceView[] =>
  [...new Set(list.map((f) => f.category))].map((c) => ({
    key: `f${c}`,
    source: { type: 'family', label: `가족 노하우 · ${FAMILY_LABEL[c]}` },
  }));

/** 서버 메시지와 아직 답을 못 받은 질문을 말풍선 목록으로 */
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
