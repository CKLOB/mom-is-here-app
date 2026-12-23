import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { retryTransient } from '@/shared/api';

import { fetchConsents, updateConsent, type Consent, type ConsentType } from '../api/consent';

const KEY = ['consents'] as const;

export const useConsents = () => useQuery({ queryKey: KEY, queryFn: fetchConsents });

export function useUpdateConsent() {
  const qc = useQueryClient();
  return useMutation({
    ...retryTransient,
    mutationFn: ({ type, agreed }: { type: ConsentType; agreed: boolean }) =>
      updateConsent(type, agreed),
    onMutate: async ({ type, agreed }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Consent[]>(KEY);
      qc.setQueryData<Consent[]>(KEY, (list = []) =>
        list.some((c) => c.consentType === type)
          ? list.map((c) => (c.consentType === type ? { ...c, agreed } : c))
          : [...list, { consentType: type, agreed }],
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
