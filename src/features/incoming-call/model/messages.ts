import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    channel: '안부 전화',
    accept: '받기',
    decline: '거절',
    title: (n: string) => `${n}에게서 전화가 왔어요`,
    body: '받으면 바로 통화가 시작돼요',
    mom: '엄마',
    ended: '이미 지난 전화예요',
  },
  en: {
    channel: 'Check-in calls',
    accept: 'Answer',
    decline: 'Decline',
    title: (n: string) => `${n} is calling`,
    body: 'Answer to start the call right away',
    mom: 'Mom',
    ended: 'That call has already ended',
  },
  ja: {
    channel: '見守りコール',
    accept: '応答',
    decline: '拒否',
    title: (n: string) => `${n}から電話です`,
    body: '応答するとすぐに通話が始まります',
    mom: 'お母さん',
    ended: 'この電話はすでに終わっています',
  },
});
