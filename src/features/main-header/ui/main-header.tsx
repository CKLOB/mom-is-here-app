import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { useUnreadCount } from '@/entities/notification';
import { BrandHeader } from '@/shared/ui';

export function MainHeader({ right }: { right?: ReactNode }) {
  const unread = useUnreadCount().data ?? 0;
  return (
    <BrandHeader unread={unread} onPressBell={() => router.push('/notifications')} right={right} />
  );
}
