import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    saveFailed: (what: string) => `${what}을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요`,
    what: {
      style: 'AI 말투 설정',
      calendar: '캘린더 연동 설정',
      checkIn: '안부 전화 설정',
      consent: '동의 설정',
    },
  },
  en: {
    saveFailed: (what: string) => `Couldn't save ${what}. Please try again in a moment`,
    what: {
      style: 'your AI tone',
      calendar: 'calendar sync',
      checkIn: 'check-in call settings',
      consent: 'your consent choice',
    },
  },
  ja: {
    saveFailed: (what: string) =>
      `${what}を保存できませんでした。しばらくしてからもう一度お試しください`,
    what: {
      style: 'AIの話し方',
      calendar: 'カレンダー連携',
      checkIn: '安否電話の設定',
      consent: '同意の設定',
    },
  },
});
