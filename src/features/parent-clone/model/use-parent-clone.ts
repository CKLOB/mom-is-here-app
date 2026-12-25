import { parentName, useClones, type Clone } from '@/entities/clone';
import { useT } from '@/shared/lib/i18n';
import { useMyMemberId } from '@/shared/lib/member-id';

import { messages } from './messages';

export function useParentClone(): { clone: Clone | undefined; isPending: boolean } {
  const me = useMyMemberId();
  const clones = useClones();
  const clone =
    me === null
      ? undefined
      : (clones.data ?? []).find((c) => c.parentMemberId === me && c.status !== 'RELEASED');
  return { clone, isPending: me === null || clones.isPending };
}

export function useMyActiveClones(): Clone[] {
  const me = useMyMemberId();
  const clones = useClones();
  return me === null
    ? []
    : (clones.data ?? []).filter((c) => c.parentMemberId === me && c.status === 'ACTIVE');
}

export function useMyParentName(): string {
  const { clone } = useParentClone();
  const t = useT(messages);
  return clone ? parentName(clone.parentLabel) : t.parents;
}
