import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authHeaders } from '@/shared/api';

import {
  createPersona,
  deletePersona,
  deletePersonaPhoto,
  fetchDefaultVoices,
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

export const useDefaultVoices = (relationLabel: string) =>
  useQuery({
    queryKey: ['ai-voice-defaults', relationLabel],
    queryFn: () => fetchDefaultVoices(relationLabel).catch(() => []),
    staleTime: 10 * 60_000,
    enabled: !!relationLabel,
  });

export const usePersona = (id: number | null) => {
  const q = usePersonas();
  return { ...q, persona: id == null ? undefined : q.data?.find((p) => p.id === id) };
};

export function usePersonaActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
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

export function usePersonaPhoto(persona: Pick<AiPersona, 'id' | 'hasPhoto' | 'updatedAt'>) {
  const headers = useQuery({ queryKey: ['auth-headers'], queryFn: authHeaders });
  if (!persona.hasPhoto || !headers.data) return null;
  return {
    uri: personaPhotoUrl(persona.id),
    headers: headers.data,
    cacheKey: `persona-${persona.id}-${persona.updatedAt}`,
  };
}
