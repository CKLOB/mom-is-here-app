import { defineMessages } from '@/shared/lib/i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const messages = defineMessages({
  ko: {
    unset: '미정',
    today: '오늘',
    tomorrow: '내일',
    date: (mo: number, d: number) => `${mo}월 ${d}일`,
    learning: '주기 알아가는 중',
    daily: '매일',
    every: (n: number) => `${n}일마다`,
    categories: { LAUNDRY: '빨래', CLEANING: '청소', RECYCLING: '분리수거', OTHER: '기타' },
  },
  en: {
    unset: 'Not set',
    today: 'Today',
    tomorrow: 'Tomorrow',
    date: (mo: number, d: number) => `${MONTHS[mo - 1]} ${d}`,
    learning: 'Learning your cycle',
    daily: 'Daily',
    every: (n: number) => `Every ${n} days`,
    categories: {
      LAUNDRY: 'Laundry',
      CLEANING: 'Cleaning',
      RECYCLING: 'Recycling',
      OTHER: 'Other',
    },
  },
  ja: {
    unset: '未定',
    today: '今日',
    tomorrow: '明日',
    date: (mo: number, d: number) => `${mo}月${d}日`,
    learning: '周期を学習中',
    daily: '毎日',
    every: (n: number) => `${n}日ごと`,
    categories: { LAUNDRY: '洗濯', CLEANING: '掃除', RECYCLING: '分別ゴミ', OTHER: 'その他' },
  },
});
