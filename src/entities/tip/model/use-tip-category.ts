import { useT } from '@/shared/lib/i18n';

import { messages } from './messages';

export const TIP_CATEGORIES = ['요리', '세탁', '청소', '주거', '장보기'] as const;

export function useTipCategoryLabel() {
  const labels: Record<string, string> = useT(messages).category;
  return (category: string) => labels[category] ?? category;
}
