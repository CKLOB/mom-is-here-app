import { defineMessages, tr } from './i18n';

const m = defineMessages({
  ko: {
    week: ['일', '월', '화', '수', '목', '금', '토'],
    label: (mo: number, d: number, w: string) => `${mo}월 ${d}일 ${w}요일`,
  },
  en: {
    week: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    label: (mo: number, d: number, w: string) => `${w}, ${MONTHS[mo - 1]} ${d}`,
  },
  ja: {
    week: ['日', '月', '火', '水', '木', '金', '土'],
    label: (mo: number, d: number, w: string) => `${mo}月${d}日（${w}）`,
  },
});

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function todayLabel(now = new Date()): string {
  const t = tr(m);
  return t.label(now.getMonth() + 1, now.getDate(), t.week[now.getDay()]);
}
