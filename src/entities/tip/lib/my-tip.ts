import type { MyTipItem } from '../api/tip';

export type MyTipView = {
  id: number;
  title: string;
  body: string;
  category: string;
  status: 'review' | 'posted' | 'hidden';
  createdAt: string;
  reason?: string;
  saves: number;
};

const STATUS = { PENDING: 'review', PUBLISHED: 'posted', HIDDEN: 'hidden' } as const;

export function toMyTipView(t: MyTipItem): MyTipView {
  return {
    id: t.id,
    title: t.title,
    body: t.body,
    category: t.source?.split(' · ')[0] || '생활',
    status: STATUS[t.reviewStatus],
    createdAt: t.createdAt,
    reason: t.hiddenReason ?? undefined,
    saves: t.savedCount,
  };
}
