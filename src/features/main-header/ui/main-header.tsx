import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { useUnreadCount } from '@/entities/notification';
import { BrandHeader } from '@/shared/ui';

/** 메인 탭 헤더: 워드마크 + 안 읽은 알림 점. 벨을 누르면 알림 화면 */
export function MainHeader({ right }: { right?: ReactNode }) {
  const unread = useUnreadCount().data ?? 0;
  return (
    <BrandHeader unread={unread} onPressBell={() => router.push('/notifications')} right={right} />
  );
}
