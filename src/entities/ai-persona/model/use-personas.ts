import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authHeaders } from '@/shared/api';

import {
  createPersona,
  deletePersona,
  deletePersonaPhoto,
  fetchPersonas,
  personaPhotoUrl,
  updatePersona,
  uploadPersonaPhoto,
  type AiPersona,
  type PersonaBody,
  type PersonaPhotoFile,
} from '../api/ai-persona';

const KEY = ['ai-personas'] as const;

export const usePersonas = () => useQuery({ queryKey: KEY, queryFn: fetchPersonas });

/** 목록에서 한 명 찾기 (수정 화면용) */
export const usePersona = (id: number | null) => {
  const q = usePersonas();
  return { ...q, persona: id == null ? undefined : q.data?.find((p) => p.id === id) };
};

export function usePersonaActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  /** 서버가 돌려준 값으로 목록의 한 줄을 바로 바꾼다 */
  const put = (saved: AiPersona) =>
    qc.setQueryData<AiPersona[]>(KEY, (list) =>
      list?.some((p) => p.id === saved.id)
        ? list.map((p) => (p.id === saved.id ? saved : p))
        : [...(list ?? []), saved],
    );

  return {
    create: useMutation({
      mutationFn: createPersona,
      onSuccess: put,
      onSettled: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: number; body: Partial<PersonaBody> }) =>
        updatePersona(id, body),
      onSuccess: put,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: deletePersona,
      onSuccess: (_r, id) =>
        qc.setQueryData<AiPersona[]>(KEY, (list) => list?.filter((p) => p.id !== id)),
      onSettled: refresh,
    }),
    uploadPhoto: useMutation({
      mutationFn: ({ id, file }: { id: number; file: PersonaPhotoFile }) =>
        uploadPersonaPhoto(id, file),
      onSuccess: put,
      onSettled: refresh,
    }),
    deletePhoto: useMutation({
      mutationFn: deletePersonaPhoto,
      onSettled: refresh,
    }),
  };
}

/** 사진을 expo-image source로. 사진이 없으면 null. 사진이 바뀌면(updatedAt) 새로 받는다 */
export function usePersonaPhoto(persona: Pick<AiPersona, 'id' | 'hasPhoto' | 'updatedAt'>) {
  // 토큰은 재발급마다 바뀌므로 붙일 때마다 새로 읽는다 (메모리 캐시라 가볍다)
  const headers = useQuery({ queryKey: ['auth-headers'], queryFn: authHeaders });
  if (!persona.hasPhoto || !headers.data) return null;
  return {
    uri: personaPhotoUrl(persona.id),
    headers: headers.data,
    // 서버가 no-store로 응답하므로 앱이 직접 캐시 키를 정해 매번 다시 받지 않게 한다
    cacheKey: `persona-${persona.id}-${persona.updatedAt}`,
  };
}
