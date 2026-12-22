import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  approveFamilyRecipe,
  createFamilyRecipe,
  fetchFamilyRecipes,
  rejectFamilyRecipe,
  type FamilyRecipe,
} from '../api/family-recipe';

const KEY = ['family-recipes'] as const;

export const useFamilyRecipes = () => useQuery({ queryKey: KEY, queryFn: fetchFamilyRecipes });

export function useFamilyRecipeActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const review = (status: 'APPROVED' | 'REJECTED', fn: (id: number) => Promise<FamilyRecipe>) =>
    ({
      mutationFn: fn,
      onMutate: async (id: number) => {
        await qc.cancelQueries({ queryKey: KEY });
        const prev = qc.getQueryData<FamilyRecipe[]>(KEY);
        qc.setQueryData<FamilyRecipe[]>(KEY, (list) =>
          list?.map((r) => (r.id === id ? { ...r, status } : r)),
        );
        return { prev };
      },
      onError: (_e: Error, _id: number, ctx?: { prev?: FamilyRecipe[] }) => {
        if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
      },
      onSettled: refresh,
    }) as const;
  return {
    create: useMutation({ mutationFn: createFamilyRecipe, onSuccess: refresh }),
    approve: useMutation(review('APPROVED', approveFamilyRecipe)),
    reject: useMutation(review('REJECTED', rejectFamilyRecipe)),
  };
}
