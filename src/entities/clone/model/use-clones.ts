import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { tr } from '@/shared/lib/i18n';

import {
  answerInterview,
  approveProfile,
  consentClone,
  fetchClones,
  fetchInterview,
  fetchProfile,
  generateProfile,
  releaseClone,
  setCloneEnabled,
  requestClone,
  type Clone,
  type ParentLabel,
} from '../api/clone';
import { messages } from './messages';

const KEY = ['clones'] as const;
const interviewKey = (id: number) => ['clone-interview', id] as const;
const profileKey = (id: number) => ['clone-profile', id] as const;

export const useClones = () => useQuery({ queryKey: KEY, queryFn: fetchClones });

export function useRequestClone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: requestClone,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const parentName = (label: ParentLabel) => {
  const t = tr(messages);
  return label === 'DAD' ? t.dad : t.mom;
};

export const useInterview = (cloneId?: number) =>
  useQuery({
    queryKey: interviewKey(cloneId ?? 0),
    queryFn: () => fetchInterview(cloneId!),
    enabled: cloneId !== undefined,
  });

export const useCloneProfile = (cloneId?: number, enabled = true) =>
  useQuery({
    queryKey: profileKey(cloneId ?? 0),
    queryFn: () => fetchProfile(cloneId!),
    enabled: cloneId !== undefined && enabled,
  });

function useRefresh(cloneId: number) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: KEY }),
      qc.invalidateQueries({ queryKey: interviewKey(cloneId) }),
      qc.invalidateQueries({ queryKey: profileKey(cloneId) }),
    ]);
}

export function useConsentClone(cloneId: number) {
  const refresh = useRefresh(cloneId);
  return useMutation({ mutationFn: () => consentClone(cloneId), onSuccess: refresh });
}

export function useAnswerInterview(cloneId: number) {
  const refresh = useRefresh(cloneId);
  return useMutation({
    mutationFn: ({ no, answer }: { no: number; answer: string }) =>
      answerInterview(cloneId, no, answer),
    onSuccess: refresh,
  });
}

export function useGenerateProfile(cloneId: number) {
  const refresh = useRefresh(cloneId);
  return useMutation({ mutationFn: () => generateProfile(cloneId), onSuccess: refresh });
}

export function useApproveProfile(cloneId: number) {
  const refresh = useRefresh(cloneId);
  return useMutation({
    mutationFn: (itemIds: number[]) => approveProfile(cloneId, itemIds),
    onSuccess: refresh,
  });
}

export function useSetCloneEnabled() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) => setCloneEnabled(id, enabled),
    onSuccess: (clone) =>
      qc.setQueryData<Clone[]>(KEY, (list) =>
        list?.map((c) => (c.id === clone.id ? { ...c, ...clone } : c)),
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useReleaseClone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: releaseClone,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
