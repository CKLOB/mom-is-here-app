import { useClones, type Clone } from '@/entities/clone';
import { useMyMemberId } from '@/shared/lib/member-id';

/** 내가 부모로 참여한, 해제되지 않은 가장 최근 클론. 서버가 최신순으로 준다 */
export function useParentClone(): { clone: Clone | undefined; isPending: boolean } {
  const me = useMyMemberId();
  const clones = useClones();
  const clone =
    me === null
      ? undefined
      : (clones.data ?? []).find((c) => c.parentMemberId === me && c.status !== 'RELEASED');
  return { clone, isPending: me === null || clones.isPending };
}
