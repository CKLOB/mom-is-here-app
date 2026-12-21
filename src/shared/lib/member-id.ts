import { useEffect, useState } from 'react';

import { getTokens } from '@/shared/api';

export function memberIdOf(accessToken: string): string | null {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const sub = JSON.parse(atob(payload)).sub;
    return sub ? String(sub) : null;
  } catch {
    return null;
  }
}

export function useMyMemberId(): number | null {
  const [id, setId] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    getTokens().then((t) => {
      const v = t ? memberIdOf(t.accessToken) : null;
      if (alive) setId(v ? Number(v) : null);
    });
    return () => {
      alive = false;
    };
  }, []);
  return id;
}
