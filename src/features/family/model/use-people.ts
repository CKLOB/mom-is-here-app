import { useMemo } from 'react';

import { useConnections, type Connection, type RelationType } from '@/entities/connection';
import type { Person } from '@/entities/demo';

// 표시 이름이 없을 때(연결이 끊겼거나 값이 비면) 관계 이름으로 부른다
const NAME: Record<RelationType, string> = {
  PARENT: '부모님',
  SIBLING: '형제자매',
  FRIEND: '친구',
  OTHER: '가족',
};
const RELATION: Record<RelationType, string> = {
  PARENT: '부모',
  SIBLING: '형제자매',
  FRIEND: '친구',
  OTHER: '기타',
};

/** 연결 목록을 화면에서 쓰는 Person으로 바꾼다. 같은 관계가 여럿이면 번호를 붙인다 */
function toPeople(list: Connection[]): (Person & { memberId: number })[] {
  const seen: Partial<Record<RelationType, number>> = {};
  const total: Partial<Record<RelationType, number>> = {};
  for (const c of list) total[c.relationType] = (total[c.relationType] ?? 0) + 1;
  return list.map((c) => {
    const n = (seen[c.relationType] = (seen[c.relationType] ?? 0) + 1);
    const fallback =
      (total[c.relationType] ?? 0) > 1 ? `${NAME[c.relationType]} ${n}` : NAME[c.relationType];
    const name = c.displayName?.trim() || fallback;
    return {
      id: String(c.id),
      memberId: c.counterpartMemberId,
      name,
      relation: RELATION[c.relationType],
      status: 'connected',
      share: c.canShareDaily ? '일상 공유' : '공유 안 함',
      perms: { feed: c.canShareDaily, ask: true, knowhow: true },
      since: '',
    };
  });
}

/** 서버 연결 목록 기반 사람 목록 */
export function usePeople() {
  const q = useConnections();
  const people = useMemo(() => toPeople(q.data ?? []), [q.data]);
  return { people, isPending: q.isPending, isError: q.isError, refetch: q.refetch };
}

export function usePerson(id: string | undefined) {
  const { people, isPending } = usePeople();
  return { person: people.find((p) => p.id === id), isPending };
}

/** 부모 방향이 부모 쪽인 연결 (질문을 보낼 수 있는 상대) */
export function useParents() {
  const q = useConnections();
  const { people } = usePeople();
  const parents = useMemo(() => {
    const byId = new Map(people.map((p) => [p.id, p]));
    return (q.data ?? [])
      .filter((c) => c.relationType === 'PARENT' && c.parentMemberId === c.counterpartMemberId)
      .map((c) => ({
        connectionId: c.id,
        memberId: c.counterpartMemberId,
        name: byId.get(String(c.id))?.name ?? '부모님',
      }));
  }, [q.data, people]);
  return { parents, isPending: q.isPending };
}
