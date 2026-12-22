import { request } from '@/shared/api';

export type RecipeAmount = {
  name: string;
  quantity?: number | null;
  unit?: string | null;
};

export type RecipeRecommendation = {
  source: 'FAMILY' | 'COMMON';
  familyRecipeId?: number | null;
  title: string;
  ingredients: RecipeAmount[];
  missingIngredients: RecipeAmount[];
  steps: string[];
};

export const recommendRecipes = (ingredients: string[]) =>
  request<RecipeRecommendation[]>('/v1/fridge/recommendations', {
    method: 'POST',
    body: { ingredients },
  });

export const amountLabel = (a: RecipeAmount) =>
  [a.name, a.quantity != null ? String(a.quantity) + (a.unit ?? '') : (a.unit ?? '')]
    .filter(Boolean)
    .join(' ');
