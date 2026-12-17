import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  answerInterview,
  approveProfile,
  consentClone,
  fetchClones,
  fetchInterview,
  fetchProfile,
  generateProfile,
  releaseClone,
  requestClone,
  type ParentLabel,
} from '../api/clone';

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

export const parentName = (label: ParentLabel) => (label === 'DAD' ? '아빠' : '엄마');

/** 부모만 조회할 수 있다. cloneId가 없으면 부르지 않는다 */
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

/** 클론 상태가 바뀌는 동작 뒤에 목록과 인터뷰·프로필을 다시 가져온다 */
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

export function useReleaseClone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: releaseClone,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
