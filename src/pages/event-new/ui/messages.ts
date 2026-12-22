import { defineMessages } from '@/shared/lib/i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const messages = defineMessages({
  ko: {
    week: ['일', '월', '화', '수', '목', '금', '토'],
    added: (mo: number, d: number) => `${mo}월 ${d}일에 일정을 넣었어요`,
    addFailed: '일정을 넣지 못했어요. 다시 시도해 주세요',
    title: '일정 넣기',
    submit: '일정 넣기',
    needCalendar: '캘린더 연동을 켜야 일정을 넣을 수 있어요. 마이에서 켜 주세요.',
    event: '일정',
    eventPlaceholder: '예: 친구 생일 저녁',
    date: '날짜',
    time: '시간',
    place: '장소 (선택)',
    placePlaceholder: '홍대입구역',
  },
  en: {
    week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    added: (mo: number, d: number) => `Event added on ${MONTHS[mo - 1]} ${d}`,
    addFailed: "Couldn't add the event. Please try again",
    title: 'Add event',
    submit: 'Add event',
    needCalendar: 'Turn on calendar sync to add events. You can do it in Me.',
    event: 'Event',
    eventPlaceholder: "e.g. Friend's birthday dinner",
    date: 'Date',
    time: 'Time',
    place: 'Place (optional)',
    placePlaceholder: 'Central Station',
  },
  ja: {
    week: ['日', '月', '火', '水', '木', '金', '土'],
    added: (mo: number, d: number) => `${mo}月${d}日に予定を追加しました`,
    addFailed: '予定を追加できませんでした。もう一度お試しください',
    title: '予定を追加',
    submit: '予定を追加',
    needCalendar: 'カレンダー連携をオンにすると予定を追加できます。マイからオンにしてください。',
    event: '予定',
    eventPlaceholder: '例：友だちの誕生日ディナー',
    date: '日付',
    time: '時間',
    place: '場所（任意）',
    placePlaceholder: '渋谷駅',
  },
});

export const timeSheetMessages = defineMessages({
  ko: { hour: '시', minute: '분', save: '저장' },
  en: { hour: 'Hour', minute: 'Minute', save: 'Save' },
  ja: { hour: '時', minute: '分', save: '保存' },
});
