import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    time: (h: number, m: string) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`,
  },
  en: {
    time: (h: number, m: string) => `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`,
  },
  ja: {
    time: (h: number, m: string) => `${h < 12 ? '午前' : '午後'}${h % 12 || 12}:${m}`,
  },
});
