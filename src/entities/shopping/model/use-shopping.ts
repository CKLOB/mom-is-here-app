import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { tempId } from '@/shared/lib/temp-id';

import {
  addFromRecipe,
  addShoppingItem,
  confirmOwnedItem,
  deleteShoppingItem,
  fetchPantrySuggestions,
  fetchShoppingItems,
  setShoppingItemChecked,
  type ShoppingItem,
} from '../api/shopping';

const KEY = ['shopping', 'items'] as const;
const PANTRY_KEY = ['shopping', 'pantry'] as const;
const ADD_KEY = ['shopping', 'add'] as const;

export const useShoppingItems = () => useQuery({ queryKey: KEY, queryFn: fetchShoppingItems });

export const usePantrySuggestions = () =>
  useQuery({ queryKey: PANTRY_KEY, queryFn: fetchPantrySuggestions });

export function useShoppingActions() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: KEY });
    qc.invalidateQueries({ queryKey: PANTRY_KEY });
  };

  // 추가: 임시 id로 목록에 먼저 넣고, 응답이 오면 서버 항목으로 바꾼다. 실패하면 그 임시 항목만 뺀다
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
    // 연달아 담는 중이면 마지막 요청이 끝난 뒤에만 다시 받는다. 중간에 받으면 응답 전인 임시 항목이 잠깐 사라진다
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
  const owned = useMutation({
    mutationFn: confirmOwnedItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: PANTRY_KEY }),
  });

  return { add, remove, check, owned, fromRecipe };
}
