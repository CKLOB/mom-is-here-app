import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchConsents, updateConsent, type Consent, type ConsentType } from '../api/consent';

const KEY = ['consents'] as const;

export const useConsents = () => useQuery({ queryKey: KEY, queryFn: fetchConsents });

/** 목록을 먼저 바꾸고 서버에 보낸다. 실패하면 되돌린다 */
export function useUpdateConsent() {
  const qc = useQueryClient();
  return useMutation({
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
