import { router } from 'expo-router';

import { useStore } from '@/entities/demo';
import { usePermission } from '@/features/permission';
import { useT } from '@/shared/lib/i18n';

import { messages } from './messages';

export function useConnectCalendar() {
  const t = useT(messages);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const { request, sheet } = usePermission('calendar');
  const connect = () =>
    request(
      () => {
        set({ calendarLinked: true });
        showToast(t.calendarLinked);
      },
      () => router.push('/event/new'),
    );
  return { connect, sheet };
}
