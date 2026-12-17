import { request } from '@/shared/api';

export type RecipeAmount = {
  name: string;
  /** 정하지 않은 양(예: 소금 약간)이면 없다 */
  quantity?: number | null;
  unit?: string | null;
};

export type RecipeRecommendation = {
  /** FAMILY: 가족이 승인한 레시피 그대로, COMMON: AI가 제안한 일반 요리 */
  source: 'FAMILY' | 'COMMON';
  familyRecipeId?: number | null;
  title: string;
  /** 필요한 재료 전체 */
  ingredients: RecipeAmount[];
  /** 보유 재료에 없는 재료 */
  missingIngredients: RecipeAmount[];
  steps: string[];
};

/** 가진 재료로 만들 요리를 추천받는다. 가족 레시피를 먼저 주고, AI 서비스를 못 쓰면 503 */
export const recommendRecipes = (ingredients: string[]) =>
  request<RecipeRecommendation[]>('/v1/fridge/recommendations', {
    method: 'POST',
    body: { ingredients },
  });

/** 재료를 '두부 1모'처럼 보여준다 */
export const amountLabel = (a: RecipeAmount) =>
  [a.name, a.quantity != null ? String(a.quantity) + (a.unit ?? '') : (a.unit ?? '')]
    .filter(Boolean)
    .join(' ');
