import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { tempId } from '@/shared/lib/temp-id';

import {
  addFromRecipe,
  addShoppingItem,
  confirmOwnedItem,
  deleteOwnedItem,
  deleteShoppingItem,
  fetchOwnedItems,
  fetchPantrySuggestions,
  fetchShoppingItems,
  setOwnedItemExpiry,
  setShoppingItemChecked,
  type ShoppingItem,
} from '../api/shopping';

const KEY = ['shopping', 'items'] as const;
const PANTRY_KEY = ['shopping', 'pantry'] as const;
const ADD_KEY = ['shopping', 'add'] as const;
const OWNED_KEY = ['shopping', 'owned'] as const;

export const useShoppingItems = () => useQuery({ queryKey: KEY, queryFn: fetchShoppingItems });

export const usePantrySuggestions = () =>
  useQuery({ queryKey: PANTRY_KEY, queryFn: fetchPantrySuggestions });

export const useOwnedItems = () => useQuery({ queryKey: OWNED_KEY, queryFn: fetchOwnedItems });

export function useShoppingActions() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: KEY });
    qc.invalidateQueries({ queryKey: PANTRY_KEY });
  };

  const add = useMutation({
    mutationKey: ADD_KEY,
    mutationFn: addShoppingItem,
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: KEY });
      const item: ShoppingItem = {
        id: tempId(),
        name: body.name,
        quantity: body.quantity,
        checked: false,
        source: 'MANUAL',
        searchUrl: '',
        createdAt: new Date().toISOString(),
      };
      qc.setQueryData<ShoppingItem[]>(KEY, (list) => (list ? [...list, item] : list));
      return { id: item.id };
    },
    onSuccess: (saved, _b, ctx) =>
      qc.setQueryData<ShoppingItem[]>(KEY, (list) =>
        list?.map((i) => (i.id === ctx?.id ? saved : i)),
      ),
    onError: (_e, _b, ctx) =>
      qc.setQueryData<ShoppingItem[]>(KEY, (list) => list?.filter((i) => i.id !== ctx?.id)),
    onSettled: () => {
      if (qc.isMutating({ mutationKey: ADD_KEY }) === 1) refresh();
    },
  });
  const remove = useMutation({
    mutationFn: deleteShoppingItem,
    onMutate: async (id: number) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<ShoppingItem[]>(KEY);
      qc.setQueryData<ShoppingItem[]>(KEY, (list) => list?.filter((i) => i.id !== id));
      return { prev };
    },
    onError: (_e, _id, ctx) => ctx?.prev && qc.setQueryData(KEY, ctx.prev),
    onSettled: refresh,
  });
  const check = useMutation({
    mutationFn: ({ id, checked }: { id: number; checked: boolean }) =>
      setShoppingItemChecked(id, checked),
    onMutate: async ({ id, checked }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<ShoppingItem[]>(KEY);
      qc.setQueryData<ShoppingItem[]>(KEY, (list) =>
        list?.map((i) => (i.id === id ? { ...i, checked } : i)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(KEY, ctx.prev),
    onSettled: refresh,
  });
  const fromRecipe = useMutation({ mutationFn: addFromRecipe, onSuccess: refresh });
  const ownedChanged = () => {
    qc.invalidateQueries({ queryKey: OWNED_KEY });
    qc.invalidateQueries({ queryKey: PANTRY_KEY });
  };
  const owned = useMutation({ mutationFn: confirmOwnedItem, onSuccess: ownedChanged });
  const removeOwned = useMutation({ mutationFn: deleteOwnedItem, onSettled: ownedChanged });
  const ownedExpiry = useMutation({ mutationFn: setOwnedItemExpiry, onSettled: ownedChanged });

  return { add, remove, check, owned, removeOwned, ownedExpiry, fromRecipe };
}
