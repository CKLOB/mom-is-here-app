import { defineMessages, tr } from './i18n';

const m = defineMessages({
  ko: { today: '오늘', yesterday: '어제', date: (mo: number, d: number) => `${mo}월 ${d}일` },
  en: {
    today: 'Today',
    yesterday: 'Yesterday',
    date: (mo: number, d: number) => `${MONTHS[mo - 1]} ${d}`,
  },
  ja: { today: '今日', yesterday: '昨日', date: (mo: number, d: number) => `${mo}月${d}日` },
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateLabel(iso: string, now = new Date()): string {
  const t = tr(m);
  const d = new Date(iso);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86_400_000);
  if (diff === 0) return t.today;
  if (diff === 1) return t.yesterday;
  return t.date(d.getMonth() + 1, d.getDate());
}
