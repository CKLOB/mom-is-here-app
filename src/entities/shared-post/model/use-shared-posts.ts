import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authHeaders } from '@/shared/api';

import {
  attachPostImage,
  createPost,
  deletePost,
  fetchReceivedPosts,
  fetchSentPosts,
  postImageUrl,
  updatePostTargets,
  type PostImageFile,
  type SharedPost,
} from '../api/shared-post';

const KEY = ['shares'] as const;
const SENT = [...KEY, 'sent'] as const;
const RECEIVED = [...KEY, 'received'] as const;

/** 내가 올린 글 */
export const useSentPosts = () => useQuery({ queryKey: SENT, queryFn: fetchSentPosts });

/** 나에게 공유된 글 */
export const useReceivedPosts = () => useQuery({ queryKey: RECEIVED, queryFn: fetchReceivedPosts });

type CreateInput = { caption: string; targetMemberIds: number[]; image?: PostImageFile };

export function useSharedPostActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: SENT });
  const optimistic = async (change: (list: SharedPost[]) => SharedPost[]) => {
    await qc.cancelQueries({ queryKey: SENT });
    const prev = qc.getQueryData<SharedPost[]>(SENT);
    qc.setQueryData<SharedPost[]>(SENT, (list) => (list ? change(list) : list));
    return { prev };
  };
  const rollback = (ctx?: { prev?: SharedPost[] }) => {
    if (ctx?.prev) qc.setQueryData(SENT, ctx.prev);
  };

  return {
    /** 글을 만들고 사진이 있으면 이어서 올린다. 사진만 실패하면 imageFailed로 알린다 */
    create: useMutation({
      mutationFn: async ({ image, ...body }: CreateInput) => {
        const post = await createPost(body);
        if (!image) return { post, imageFailed: false };
        try {
          return { post: await attachPostImage(post.id, image), imageFailed: false };
        } catch {
          return { post, imageFailed: true };
        }
      },
      onSettled: refresh,
    }),
    /** 글 지우기. 목록에서 먼저 빼고, 실패하면 되돌린다 */
    remove: useMutation({
      mutationFn: deletePost,
      onMutate: (id: number) => optimistic((list) => list.filter((p) => p.id !== id)),
      onError: (_e, _id, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
    /** 보여줄 사람 바꾸기. 먼저 바꾸고, 실패하면 되돌린다 */
    setTargets: useMutation({
      mutationFn: ({ id, targetMemberIds }: { id: number; targetMemberIds: number[] }) =>
        updatePostTargets(id, targetMemberIds),
      onMutate: ({ id, targetMemberIds }) =>
        optimistic((list) => list.map((p) => (p.id === id ? { ...p, targetMemberIds } : p))),
      onError: (_e, _v, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
  };
}

/** 글 사진을 expo-image source로. 사진이 없으면 null */
export function usePostImage(post: Pick<SharedPost, 'id' | 'hasImage'>) {
  // 토큰은 재발급마다 바뀌므로 붙일 때마다 새로 읽는다 (메모리 캐시라 가볍다)
  const headers = useQuery({ queryKey: ['auth-headers'], queryFn: authHeaders });
  if (!post.hasImage || !headers.data) return null;
  return { uri: postImageUrl(post.id), headers: headers.data };
}
