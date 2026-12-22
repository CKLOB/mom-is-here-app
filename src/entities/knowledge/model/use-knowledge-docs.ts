import { useQuery } from '@tanstack/react-query';

import { fetchKnowledge, type KnowledgeCategory } from '../api/knowledge';

export const KNOWLEDGE_LABEL: Record<KnowledgeCategory, string> = {
  COOKING: '요리',
  LAUNDRY: '세탁',
  CLEANING: '청소',
  HOUSING: '주거',
  GROCERY: '장보기',
};

export const useKnowledgeDocs = (category: KnowledgeCategory | undefined, keyword = '') =>
  useQuery({
    queryKey: ['knowledge-docs', category ?? 'all', keyword.trim()],
    queryFn: () => fetchKnowledge(category, keyword),
    staleTime: 5 * 60_000,
  });
