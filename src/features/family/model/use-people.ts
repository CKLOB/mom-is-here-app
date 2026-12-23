import { useMemo } from 'react';

import { useConnections, type Connection, type RelationType } from '@/entities/connection';
import type { Person } from '@/entities/demo';
import { useT, type MessageShape } from '@/shared/lib/i18n';

import { messages } from './messages';

type T = MessageShape<(typeof messages)['ko']>;

type Role = RelationType | 'CHILD';

const roleOf = (c: Connection): Role =>
  c.relationType === 'PARENT' &&
  c.parentMemberId != null &&
  c.parentMemberId !== c.counterpartMemberId
    ? 'CHILD'
    : c.relationType;

function toPeople(
  list: Connection[],
  t: T,
): (Person & { memberId: number; relationType: RelationType; role: Role })[] {
  const seen: Partial<Record<Role, number>> = {};
  const total: Partial<Record<Role, number>> = {};
  for (const c of list) total[roleOf(c)] = (total[roleOf(c)] ?? 0) + 1;
  return list.map((c) => {
    const role = roleOf(c);
    const n = (seen[role] = (seen[role] ?? 0) + 1);
    const fallback = (total[role] ?? 0) > 1 ? `${t.name[role]} ${n}` : t.name[role];
    const name = c.displayName?.trim() || fallback;
    return {
      id: String(c.id),
      memberId: c.counterpartMemberId,
      relationType: c.relationType,
      role,
      name,
      relation: t.relation[role],
      status: 'connected',
      share: c.canShareDaily ? t.shareDaily : t.shareNone,
      perms: { feed: c.canShareDaily, ask: true, knowhow: true },
      since: '',
    };
  });
}

export function usePeople() {
  const q = useConnections();
  const t = useT(messages);
  const people = useMemo(() => toPeople(q.data ?? [], t), [q.data, t]);
  return { people, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}

export function usePerson(id: string | undefined) {
  const { people, isPending } = usePeople();
  return { person: people.find((p) => p.id === id), isPending };
}

export function useParents() {
  const q = useConnections();
  const t = useT(messages);
  const { people } = usePeople();
  const parents = useMemo(() => {
    const byId = new Map(people.map((p) => [p.id, p]));
    return (q.data ?? [])
      .filter((c) => c.relationType === 'PARENT' && c.parentMemberId === c.counterpartMemberId)
      .map((c) => ({
        connectionId: c.id,
        memberId: c.counterpartMemberId,
        name: byId.get(String(c.id))?.name ?? t.parent,
      }));
  }, [q.data, people, t]);
  return { parents, isPending: q.isPending };
}
