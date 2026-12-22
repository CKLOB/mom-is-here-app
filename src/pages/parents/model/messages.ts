import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    family: { LIFESTYLE: '생활 습관', ADVICE: '조언', EXPRESSION: '말투' },
    familyKnowhow: (c: string) => `가족 노하우 · ${c}`,
  },
  en: {
    family: { LIFESTYLE: 'Habits', ADVICE: 'Advice', EXPRESSION: 'Way of talking' },
    familyKnowhow: (c: string) => `Family know-how · ${c}`,
  },
  ja: {
    family: { LIFESTYLE: '生活習慣', ADVICE: 'アドバイス', EXPRESSION: '話し方' },
    familyKnowhow: (c: string) => `家族のノウハウ · ${c}`,
  },
});
