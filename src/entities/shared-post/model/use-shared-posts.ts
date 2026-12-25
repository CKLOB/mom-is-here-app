import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LIVE } from '@/shared/lib/query';

import { ApiError, authHeaders } from '@/shared/api';

import {
  attachPostImage,
  createPost,
  deletePost,
  fetchReceivedPosts,
  fetchSentPosts,
  postImageUrl,
  reportPost,
  updatePostCaption,
  updatePostTargets,
  type PostImageFile,
  type SharedPost,
} from '../api/shared-post';

const KEY = ['shares'] as const;
const SENT = [...KEY, 'sent'] as const;
const RECEIVED = [...KEY, 'received'] as const;

export const useSentPosts = () => useQuery({ queryKey: SENT, queryFn: fetchSentPosts, ...LIVE });

export const useReceivedPosts = () =>
  useQuery({ queryKey: RECEIVED, queryFn: fetchReceivedPosts, ...LIVE });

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
    attachImage: useMutation({
      mutationFn: ({ id, image }: { id: number; image: PostImageFile }) =>
        attachPostImage(id, image),
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: deletePost,
      onMutate: (id: number) => optimistic((list) => list.filter((p) => p.id !== id)),
      onError: (_e, _id, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
    setCaption: useMutation({
      mutationFn: ({ id, caption }: { id: number; caption: string }) =>
        updatePostCaption(id, caption),
      onMutate: ({ id, caption }) =>
        optimistic((list) => list.map((p) => (p.id === id ? { ...p, caption } : p))),
      onError: (_e, _v, ctx) => rollback(ctx),
      onSettled: refresh,
    }),
    report: useMutation({
      mutationFn: ({ id, reason }: { id: number; reason: string }) => reportPost(id, reason),
      onError: (e) => {
        if (e instanceof ApiError && e.status === 404) qc.invalidateQueries({ queryKey: RECEIVED });
      },
    }),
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

export function usePostImage(post: Pick<SharedPost, 'id' | 'hasImage'>) {
  const headers = useQuery({ queryKey: ['auth-headers'], queryFn: authHeaders });
  if (!post.hasImage || !headers.data) return null;
  return { uri: postImageUrl(post.id), headers: headers.data };
}
