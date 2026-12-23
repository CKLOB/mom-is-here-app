import { useMemo } from 'react';

import { useFamilyRecipes, type FamilyRecipe } from '@/entities/family-recipe';
import { useStore, type Recipe, type Tip } from '@/entities/demo';
import { useSavedTips, useTips, type TipItem } from '@/entities/tip';
import { useT, type MessageShape } from '@/shared/lib/i18n';

import { messages } from './messages';

type T = MessageShape<(typeof messages)['ko']>;

export const packTipSource = (category: string, source: string) => `${category} · ${source}`;
const unpackCategory = (source?: string | null) => source?.split(' · ')[0] || '생활';

function toTip(t: TipItem, saved: Set<number>, author: string): Tip {
  return {
    id: String(t.id),
    author,
    title: t.title,
    body: t.body,
    category: unpackCategory(t.source),
    saves: 0,
    verified: t.reviewStatus === 'PUBLISHED' && !t.unverified,
    saved: saved.has(t.id),
  };
}

export function useTipFeed(keyword: string, onlySaved: boolean) {
  const all = useTips(keyword);
  const saved = useSavedTips();
  const t = useT(messages);
  const blocked = useStore((s) => s.blockedTipAuthors);
  const source = onlySaved ? saved.data : all.data;
  const items = useMemo(
    () => (source ?? []).filter((x) => !blocked.includes(x.memberId)),
    [source, blocked],
  );
  const tips = useMemo(() => {
    const ids = new Set((saved.data ?? []).map((x) => x.id));
    return items.map((x) => toTip(x, ids, t.tipAuthor));
  }, [items, saved.data, t]);
  const q = onlySaved ? saved : all;
  return {
    tips,
    raw: items,
    isPending: q.isPending,
    isError: q.isError,
    refetch: q.refetch,
  };
}

const recipeOf = (r: FamilyRecipe, t: T): Recipe => ({
  id: `f${r.id}`,
  title: r.title,
  by: t.family,
  minutes: 0,
  serves: '',
  ingredients: r.ingredients.map((i) => ({ name: i.name, qty: i.quantity ?? '', have: false })),
  steps: r.steps,
  memo: r.body || undefined,
  source: { type: 'family', label: t.familyRecipe },
});

export function useFamilyRecipeList() {
  const q = useFamilyRecipes();
  const t = useT(messages);
  const { recipes, pending } = useMemo(() => {
    const list = (q.data ?? []).filter((r) => r.kind === 'RECIPE');
    return {
      recipes: list.filter((r) => r.status === 'APPROVED').map((r) => recipeOf(r, t)),
      pending: list.filter((r) => r.status === 'PENDING'),
    };
  }, [q.data, t]);
  return { recipes, pending, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}
