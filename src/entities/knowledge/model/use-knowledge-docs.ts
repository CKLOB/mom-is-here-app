import { useQuery } from '@tanstack/react-query';

import { useT } from '@/shared/lib/i18n';

import { fetchKnowledge, type KnowledgeCategory } from '../api/knowledge';
import { messages } from './messages';

export const useKnowledgeLabel = (): Record<KnowledgeCategory, string> => useT(messages).category;

export const useKnowledgeDocs = (category: KnowledgeCategory | undefined, keyword = '') =>
  useQuery({
    queryKey: ['knowledge-docs', category ?? 'all', keyword.trim()],
    queryFn: () => fetchKnowledge(category, keyword),
    staleTime: 5 * 60_000,
  });
