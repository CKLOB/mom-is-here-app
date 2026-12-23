import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  approveFamilyRecipe,
  createFamilyRecipe,
  deleteFamilyRecipe,
  fetchFamilyRecipes,
  rejectFamilyRecipe,
  type FamilyRecipe,
  type ReviewFamilyRecipe,
} from '../api/family-recipe';

const KEY = ['family-recipes'] as const;

export const useFamilyRecipes = () => useQuery({ queryKey: KEY, queryFn: fetchFamilyRecipes });

export function useFamilyRecipeActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const review = (
    status: 'APPROVED' | 'REJECTED',
    fn: (r: ReviewFamilyRecipe) => Promise<FamilyRecipe>,
  ) =>
    ({
      mutationFn: fn,
      onMutate: async ({ id }: ReviewFamilyRecipe) => {
        await qc.cancelQueries({ queryKey: KEY });
        const prev = qc.getQueryData<FamilyRecipe[]>(KEY);
        qc.setQueryData<FamilyRecipe[]>(KEY, (list) =>
          list?.map((r) => (r.id === id ? { ...r, status } : r)),
        );
        return { prev };
      },
      onError: (_e: Error, _r: ReviewFamilyRecipe, ctx?: { prev?: FamilyRecipe[] }) => {
        if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
      },
      onSettled: refresh,
    }) as const;
  return {
    create: useMutation({ mutationFn: createFamilyRecipe, onSuccess: refresh }),
    approve: useMutation(review('APPROVED', approveFamilyRecipe)),
    reject: useMutation(review('REJECTED', rejectFamilyRecipe)),
    remove: useMutation({ mutationFn: deleteFamilyRecipe, onSuccess: refresh }),
  };
}
