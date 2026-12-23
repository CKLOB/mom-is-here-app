import { Platform } from 'react-native';

import { filePart } from '@/shared/lib/file-part';
import { apiUrl, request } from '@/shared/api';

export type SharedPost = {
  id: number;
  authorMemberId: number;
  displayName?: string | null;
  caption: string;
  hasImage: boolean;
  targetMemberIds: number[];
  createdAt: string;
};

export type PostImageFile = { uri: string; name?: string | null; mimeType?: string | null };

export const fetchSentPosts = () => request<SharedPost[]>('/v1/shares/sent');

export const fetchReceivedPosts = () => request<SharedPost[]>('/v1/shares/received');

export const fetchPost = (id: number) => request<SharedPost>(`/v1/shares/${id}`);

export const createPost = (body: { caption: string; targetMemberIds: number[] }) =>
  request<SharedPost>('/v1/shares', { method: 'POST', body });

export const deletePost = (id: number) => request<void>(`/v1/shares/${id}`, { method: 'DELETE' });

export const updatePostTargets = (id: number, targetMemberIds: number[]) =>
  request<SharedPost>(`/v1/shares/${id}/targets`, { method: 'PUT', body: { targetMemberIds } });

export const updatePostCaption = (id: number, caption: string) =>
  request<SharedPost>(`/v1/shares/${id}`, { method: 'PATCH', body: { caption } });

export const reportPost = (id: number, reason: string) =>
  request<{ id: number }>(`/v1/shares/${id}/reports`, { method: 'POST', body: { reason } });

export async function attachPostImage(id: number, file: PostImageFile) {
  const type = file.mimeType ?? 'image/jpeg';
  const name = file.name ?? `photo.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('image', await (await fetch(file.uri)).blob(), name);
  } else {
    form.append('image', filePart(file.uri, name, type));
  }
  return request<SharedPost>(`/v1/shares/${id}/image`, { method: 'PUT', body: form });
}

export const postImageUrl = (id: number) => apiUrl(`/v1/shares/${id}/image`);
