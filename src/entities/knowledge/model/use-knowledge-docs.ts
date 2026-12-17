import { useQuery } from '@tanstack/react-query';

import { fetchKnowledge, type KnowledgeCategory } from '../api/knowledge';

/** 화면에 쓰는 한글 분류 이름 */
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
    // 지식 문서는 자주 바뀌지 않는다
    staleTime: 5 * 60_000,
  });
