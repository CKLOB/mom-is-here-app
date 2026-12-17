import { Platform } from 'react-native';

import { apiUrl, request } from '@/shared/api';

export type SharedPost = {
  id: number;
  authorMemberId: number;
  /** 작성자 표시 이름. 연결이 끊기면 없다 */
  displayName?: string | null;
  caption: string;
  hasImage: boolean;
  targetMemberIds: number[];
  createdAt: string;
};

/** 기기에서 고른 사진 (expo-image-picker asset) */
export type PostImageFile = { uri: string; name?: string | null; mimeType?: string | null };

export const fetchSentPosts = () => request<SharedPost[]>('/v1/shares/sent');

export const fetchReceivedPosts = () => request<SharedPost[]>('/v1/shares/received');

export const fetchPost = (id: number) => request<SharedPost>(`/v1/shares/${id}`);

export const createPost = (body: { caption: string; targetMemberIds: number[] }) =>
  request<SharedPost>('/v1/shares', { method: 'POST', body });

export const deletePost = (id: number) => request<void>(`/v1/shares/${id}`, { method: 'DELETE' });

export const updatePostTargets = (id: number, targetMemberIds: number[]) =>
  request<SharedPost>(`/v1/shares/${id}/targets`, { method: 'PUT', body: { targetMemberIds } });

/** 사진 첨부 (multipart `image`). 5MB 이하 JPEG·PNG·GIF·WEBP·HEIC. 이미 있으면 바뀐다 */
export async function attachPostImage(id: number, file: PostImageFile) {
  const type = file.mimeType ?? 'image/jpeg';
  const name = file.name ?? `photo.${type.split('/')[1] ?? 'jpg'}`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('image', await (await fetch(file.uri)).blob(), name);
  } else {
    // RN의 FormData는 { uri, name, type }으로 파일을 보낸다
    form.append('image', { uri: file.uri, name, type } as unknown as Blob);
  }
  return request<SharedPost>(`/v1/shares/${id}/image`, { method: 'PUT', body: form });
}

/** 사진 조회 주소. 인증 헤더를 붙여 불러와야 한다 (usePostImage) */
export const postImageUrl = (id: number) => apiUrl(`/v1/shares/${id}/image`);
