import { useEffect, useRef } from 'react';

import { useStore } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { requestPushPermission, syncPushPermission } from '@/features/push-token';

export function PushPrompt() {
  const push = usePermission('push');
  const tutorialPending = useStore((s) => s.tutorialPending);
  const asked = useStore((s) => s.pushAsked);
  const started = useRef(false);

  useEffect(() => {
    if (tutorialPending || asked || started.current) return;
    started.current = true;
    syncPushPermission()
      .then((perm) => {
        if (perm !== 'ask') return;
        useStore.getState().set({ pushAsked: true });
        push.request(() => {
          requestPushPermission();
        });
      })
      .catch(() => {
        started.current = false;
      });
  }, [tutorialPending, asked, push]);

  return push.sheet;
}
