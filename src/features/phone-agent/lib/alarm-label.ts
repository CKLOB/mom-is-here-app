import { defineMessages, tr } from '@/shared/lib/i18n';

const m = defineMessages({
  ko: {
    today: '오늘',
    tomorrow: '내일',
    date: (mo: number, d: number) => `${mo}월 ${d}일`,
    time: (h: number, mm: string) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${mm}`,
    join: (day: string, time: string) => `${day} ${time}`,
  },
  en: {
    today: 'Today',
    tomorrow: 'Tomorrow',
    date: (mo: number, d: number) => `${mo}/${d}`,
    time: (h: number, mm: string) => `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`,
    join: (day: string, time: string) => `${day} ${time}`,
  },
  ja: {
    today: '今日',
    tomorrow: '明日',
    date: (mo: number, d: number) => `${mo}月${d}日`,
    time: (h: number, mm: string) => `${h < 12 ? '午前' : '午後'}${h % 12 || 12}:${mm}`,
    join: (day: string, time: string) => `${day} ${time}`,
  },
});

export function alarmTimeLabel(at: number, now = new Date()): string {
  const t = tr(m);
  const d = new Date(at);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86_400_000);
  const dayLabel =
    diff === 0 ? t.today : diff === 1 ? t.tomorrow : t.date(d.getMonth() + 1, d.getDate());
  return t.join(dayLabel, t.time(d.getHours(), String(d.getMinutes()).padStart(2, '0')));
}
