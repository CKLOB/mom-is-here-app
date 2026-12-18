import { request } from '@/shared/api';

export type ShoppingItem = {
  id: number;
  name: string;
  quantity?: string;
  checked: boolean;
  source: 'MANUAL' | 'RECIPE';
  sourceName?: string;
  searchUrl: string;
  createdAt: string;
};

export const fetchShoppingItems = () => request<ShoppingItem[]>('/v1/shopping/items');

export const addShoppingItem = (body: { name: string; quantity?: string }) =>
  request<ShoppingItem>('/v1/shopping/items', { method: 'POST', body });

export const setShoppingItemChecked = (id: number, checked: boolean) =>
  request<ShoppingItem>(`/v1/shopping/items/${id}/check`, { method: 'PATCH', body: { checked } });

export const deleteShoppingItem = (id: number) =>
  request<void>(`/v1/shopping/items/${id}`, { method: 'DELETE' });

/** 집에 있다고 알린 물품. 다음 레시피 추천에서 부족한 재료로 치지 않는다 */
export const confirmOwnedItem = (name: string) =>
  request<unknown>('/v1/shopping/owned-items', { method: 'POST', body: { name } });

/** 레시피에서 부족한 재료를 한 번에 담는다 */
export const addFromRecipe = (body: { recipeName: string; ingredients: string[] }) =>
  request<ShoppingItem[]>('/v1/shopping/items/from-recipe', { method: 'POST', body });

/** 집에 있는지 물어볼 재료. 장보기에 담은 레시피 재료와, 산 지 오래된 재료가 온다 */
export type PantrySuggestion = { name: string; reason: string; relatedRecipeId: number | null };

export const fetchPantrySuggestions = () =>
  request<PantrySuggestion[]>('/v1/shopping/pantry-suggestions');
