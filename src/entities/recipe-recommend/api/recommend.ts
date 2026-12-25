import { Platform } from 'react-native';

import { request } from '@/shared/api';
import { filePart } from '@/shared/lib/file-part';

export type RecipeAmount = {
  name: string;
  quantity?: number | null;
  unit?: string | null;
};

export type UnusedIngredient = { name: string; reason: 'NOT_USED' | 'NOT_FOOD' };

export type RecipeRecommendation = {
  source: 'FAMILY' | 'COMMON';
  familyRecipeId?: number | null;
  title: string;
  ingredients: RecipeAmount[];
  missingIngredients: RecipeAmount[];
  steps: string[];
  cookMinutes?: number | null;
  usedIngredients?: string[] | null;
  unusedIngredients?: UnusedIngredient[] | null;
};

export type RecommendBody = { ingredients: string[]; maxCookMinutes?: number };

export const recommendRecipes = (body: RecommendBody) =>
  request<RecipeRecommendation[]>('/v1/fridge/recommendations', { method: 'POST', body });

const TIGHT_UNIT = /^(?:g|kg|mg|ml|l|cc|%)$/i;

const withUnit = (quantity: number | string, unit: string) =>
  /^[a-z]/i.test(unit) && !TIGHT_UNIT.test(unit) ? `${quantity} ${unit}` : `${quantity}${unit}`;

export const amountLabel = (a: RecipeAmount) => {
  const unit = a.unit?.trim() ?? '';
  return [a.name, a.quantity != null ? withUnit(a.quantity, unit) : unit].filter(Boolean).join(' ');
};

export type FridgePhoto = { uri: string; name?: string | null; mimeType?: string | null };

export type FridgeCandidate = RecipeAmount & { uncertain?: boolean };

export type FridgeScan = {
  id: number;
  ingredients: string[];
  candidates?: FridgeCandidate[];
  recognitionFailed?: boolean;
};

export async function scanFridge(photo: FridgePhoto) {
  const type = photo.mimeType ?? 'image/jpeg';
  const name = photo.name ?? `fridge.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('image', await (await fetch(photo.uri)).blob(), name);
  } else {
    form.append('image', filePart(photo.uri, name, type));
  }
  return request<FridgeScan>('/v1/fridge/scans', {
    method: 'POST',
    body: form,
  });
}
