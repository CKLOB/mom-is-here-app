import { parentName, useClones, type Clone } from '@/entities/clone';
import { useMyMemberId } from '@/shared/lib/member-id';

export function useParentClone(): { clone: Clone | undefined; isPending: boolean } {
  const me = useMyMemberId();
  const clones = useClones();
  const clone =
    me === null
      ? undefined
      : (clones.data ?? []).find((c) => c.parentMemberId === me && c.status !== 'RELEASED');
  return { clone, isPending: me === null || clones.isPending };
}

export function useMyParentName(): string {
  const { clone } = useParentClone();
  return clone ? parentName(clone.parentLabel) : '부모님';
}
