import { useMemo } from 'react';

import { useFamilyRecipes, type FamilyRecipe } from '@/entities/family-recipe';
import type { Recipe, Tip } from '@/entities/demo';
import { useSavedTips, useTips, type TipItem } from '@/entities/tip';

/** 팁 분류와 출처는 서버에 'source' 한 칸뿐이라 '분류 · 출처'로 묶어 저장한다 */
export const packTipSource = (category: string, source: string) => `${category} · ${source}`;
const unpackCategory = (source?: string | null) => source?.split(' · ')[0] || '생활';

function toTip(t: TipItem, saved: Set<number>): Tip {
  return {
    id: String(t.id),
    author: '자취 사용자',
    title: t.title,
    body: t.body,
    category: unpackCategory(t.source),
    saves: 0,
    verified: t.reviewStatus === 'PUBLISHED' && !t.unverified,
    saved: saved.has(t.id),
  };
}

/** 공개 팁 목록과 저장 여부. onlySaved면 저장한 팁만 */
export function useTipFeed(keyword: string, onlySaved: boolean) {
  const all = useTips(keyword);
  const saved = useSavedTips();
  const items = onlySaved ? saved.data : all.data;
  const tips = useMemo(() => {
    const ids = new Set((saved.data ?? []).map((t) => t.id));
    return (items ?? []).map((t) => toTip(t, ids));
  }, [items, saved.data]);
  const q = onlySaved ? saved : all;
  return {
    tips,
    raw: items ?? [],
    isPending: q.isPending,
    isError: q.isError,
    refetch: q.refetch,
  };
}

const recipeOf = (r: FamilyRecipe): Recipe => ({
  id: `f${r.id}`,
  title: r.title,
  by: '가족',
  minutes: 0,
  serves: '',
  ingredients: r.ingredients.map((i) => ({ name: i.name, qty: i.quantity ?? '', have: false })),
  steps: r.steps,
  memo: r.body || undefined,
  source: { type: 'family', label: '가족 레시피' },
});

/** 승인된 가족 레시피(화면용)와 승인 대기 중인 것(원본) */
export function useFamilyRecipeList() {
  const q = useFamilyRecipes();
  const { recipes, pending } = useMemo(() => {
    const list = (q.data ?? []).filter((r) => r.kind === 'RECIPE');
    return {
      recipes: list.filter((r) => r.status === 'APPROVED').map(recipeOf),
      pending: list.filter((r) => r.status === 'PENDING'),
    };
  }, [q.data]);
  return { recipes, pending, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}
