import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addFromRecipe,
  addShoppingItem,
  confirmOwnedItem,
  deleteShoppingItem,
  fetchShoppingItems,
  setShoppingItemChecked,
  type ShoppingItem,
} from '../api/shopping';

const KEY = ['shopping', 'items'] as const;

export const useShoppingItems = () => useQuery({ queryKey: KEY, queryFn: fetchShoppingItems });

export function useShoppingActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });

  const add = useMutation({ mutationFn: addShoppingItem, onSuccess: refresh });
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
  // 체크는 바로 반영하고, 실패하면 되돌린다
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
  const owned = useMutation({ mutationFn: confirmOwnedItem });

  return { add, remove, check, owned, fromRecipe };
}
