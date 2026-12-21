import { request } from '@/shared/api';

export type KnowledgeCategory = 'COOKING' | 'LAUNDRY' | 'CLEANING' | 'HOUSING' | 'GROCERY';

export type KnowledgeDoc = {
  id: number;
  category: KnowledgeCategory;
  title: string;
  body: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
};

type Page<T> = { content: T[] };

const SIZE = 100;

export const fetchKnowledge = (category: KnowledgeCategory | undefined, keyword: string) => {
  const c = category ? `&category=${category}` : '';
  const k = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : '';
  return request<Page<KnowledgeDoc>>(`/v1/knowledge-documents?page=0&size=${SIZE}${c}${k}`).then(
    (p) => p.content,
  );
};
