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

export type OwnedItem = { id: number; name: string };

export const fetchOwnedItems = () => request<OwnedItem[]>('/v1/shopping/owned-items');

export const confirmOwnedItem = (name: string) =>
  request<unknown>('/v1/shopping/owned-items', { method: 'POST', body: { name } });

export const addFromRecipe = (body: { recipeName: string; ingredients: string[] }) =>
  request<ShoppingItem[]>('/v1/shopping/items/from-recipe', { method: 'POST', body });

export type PantrySuggestion = { name: string; reason: string; relatedRecipeId: number | null };

export const fetchPantrySuggestions = () =>
  request<PantrySuggestion[]>('/v1/shopping/pantry-suggestions');
