import { useMemo } from 'react';

import { useConnections } from '@/entities/connection';
import { useFamilyRecipes, type FamilyRecipe } from '@/entities/family-recipe';
import { useStore, type Recipe, type Tip } from '@/entities/demo';
import { useOwnedItems } from '@/entities/shopping';
import { useSavedTips, useTips, type TipItem } from '@/entities/tip';
import { useT, type MessageShape } from '@/shared/lib/i18n';
import { useMyMemberId } from '@/shared/lib/member-id';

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

const recipeOf = (r: FamilyRecipe, t: T, by: string, owned: Set<string>): Recipe => ({
  id: `f${r.id}`,
  title: r.title,
  by,
  minutes: r.cookMinutes ?? 0,
  serves: '',
  ingredients: r.ingredients.map((i) => ({
    name: i.name,
    qty: i.quantity ?? '',
    have: owned.has(i.name.trim()),
  })),
  steps: r.steps,
  memo: r.body || undefined,
  source: { type: 'family', label: t.familyRecipe },
});

export function useFamilyRecipeList() {
  const q = useFamilyRecipes();
  const connections = useConnections().data;
  const ownedItems = useOwnedItems().data;
  const myId = useMyMemberId();
  const t = useT(messages);
  const { recipes, pending, rejected } = useMemo(() => {
    const names = new Map((connections ?? []).map((c) => [c.counterpartMemberId, c.displayName]));
    const owned = new Set((ownedItems ?? []).map((o) => o.name.trim()));
    const byOf = (id: number) => (id === myId ? t.me : names.get(id)?.trim() || t.family);
    const list = (q.data ?? []).filter((r) => r.kind === 'RECIPE');
    return {
      recipes: list
        .filter((r) => r.status === 'APPROVED')
        .map((r) => recipeOf(r, t, byOf(r.authorMemberId), owned)),
      pending: list.filter((r) => r.status === 'PENDING'),
      rejected: list.filter((r) => r.status === 'REJECTED' && r.authorMemberId === myId),
    };
  }, [q.data, connections, ownedItems, myId, t]);
  return {
    recipes,
    pending,
    rejected,
    isPending: q.isPending,
    isError: q.isError,
    refetch: q.refetch,
  };
}
