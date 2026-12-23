import { Platform } from 'react-native';

import { request } from '@/shared/api';
import { filePart } from '@/shared/lib/file-part';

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

export type FridgePhoto = { uri: string; name?: string | null; mimeType?: string | null };

export async function scanFridge(photo: FridgePhoto) {
  const type = photo.mimeType ?? 'image/jpeg';
  const name = photo.name ?? `fridge.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('image', await (await fetch(photo.uri)).blob(), name);
  } else {
    form.append('image', filePart(photo.uri, name, type));
  }
  return request<{ id: number; ingredients: string[] }>('/v1/fridge/scans', {
    method: 'POST',
    body: form,
  });
}
