import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { BrandHeader } from '@/shared/ui';

import { notis } from '../model/mock';
import { useStore } from '../model/store';

/** 메인 탭 헤더: 워드마크 + 안 읽은 알림 점. 벨을 누르면 알림 화면 */
export function MainHeader({ right }: { right?: ReactNode }) {
  const read = useStore((s) => s.readNotis);
  const unread = notis.filter((n) => !read.includes(n.id)).length;
  return (
    <BrandHeader unread={unread} onPressBell={() => router.push('/notifications')} right={right} />
  );
}
