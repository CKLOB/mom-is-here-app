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

export type OwnedItem = {
  id: number;
  name: string;
  confirmedAt: string;
  expiresOn?: string | null;
};

export const fetchOwnedItems = () => request<OwnedItem[]>('/v1/shopping/owned-items');

export const confirmOwnedItem = (body: { name: string; expiresOn?: string | null }) =>
  request<OwnedItem>('/v1/shopping/owned-items', { method: 'POST', body });

export const setOwnedItemExpiry = ({ id, expiresOn }: { id: number; expiresOn: string | null }) =>
  request<OwnedItem>(`/v1/shopping/owned-items/${id}/expiry`, {
    method: 'PUT',
    body: { expiresOn },
  });

export const deleteOwnedItem = (id: number) =>
  request<void>(`/v1/shopping/owned-items/${id}`, { method: 'DELETE' });

export type RecipeIngredient = { name: string; quantity?: string | null };

export async function addFromRecipe(body: { recipeName: string; ingredients: RecipeIngredient[] }) {
  const added = await request<ShoppingItem[]>('/v1/shopping/items/from-recipe', {
    method: 'POST',
    body: { recipeName: body.recipeName, ingredients: body.ingredients.map((i) => i.name) },
  });
  const qty = new Map(body.ingredients.map((i) => [i.name.trim().toLowerCase(), i.quantity]));
  return Promise.all(
    added.map((item) => {
      const quantity = qty.get(item.name.trim().toLowerCase())?.trim();
      return quantity
        ? request<ShoppingItem>(`/v1/shopping/items/${item.id}`, {
            method: 'PUT',
            body: { name: item.name, quantity: quantity.slice(0, 50) },
          }).catch(() => item)
        : item;
    }),
  );
}

export type PantrySuggestion = { name: string; reason: string; relatedRecipeId: number | null };

export const fetchPantrySuggestions = () =>
  request<PantrySuggestion[]>('/v1/shopping/pantry-suggestions');
