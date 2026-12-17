import { request } from '@/shared/api';

export type KnowledgeCategory = 'COOKING' | 'LAUNDRY' | 'CLEANING' | 'HOUSING' | 'GROCERY';

export type KnowledgeDoc = {
  id: number;
  category: KnowledgeCategory;
  title: string;
  body: string;
  /** 출처 이름·주소 */
  sourceName: string;
  sourceUrl: string;
  /** 출처 내용을 마지막으로 확인한 날짜(YYYY-MM-DD) */
  lastVerifiedAt: string;
};

type Page<T> = { content: T[] };

const SIZE = 100;

/** 생활 지식(가이드) 목록. 분류와 키워드는 서버가 거른다 */
export const fetchKnowledge = (category: KnowledgeCategory | undefined, keyword: string) => {
  const c = category ? `&category=${category}` : '';
  const k = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : '';
  return request<Page<KnowledgeDoc>>(`/v1/knowledge-documents?page=0&size=${SIZE}${c}${k}`).then(
    (p) => p.content,
  );
};
