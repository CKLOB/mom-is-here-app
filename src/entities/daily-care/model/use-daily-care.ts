import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createBill,
  deleteBill,
  fetchBills,
  payBill,
  sendWellbeing,
  updateBill,
} from '../api/daily-care';

const KEY = ['bills'] as const;

export const useBills = () => useQuery({ queryKey: KEY, queryFn: fetchBills });

export function useBillActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    create: useMutation({ mutationFn: createBill, onSettled: refresh }),
    update: useMutation({ mutationFn: updateBill, onSettled: refresh }),
    remove: useMutation({ mutationFn: deleteBill, onSettled: refresh }),
    pay: useMutation({ mutationFn: payBill, onSettled: refresh }),
  };
}

export const useSendWellbeing = () => useMutation({ mutationFn: sendWellbeing });
