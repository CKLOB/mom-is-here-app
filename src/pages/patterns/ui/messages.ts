import { defineMessages } from '@/shared/lib/i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const messages = defineMessages({
  ko: {
    title: '내 생활 주기',
    heading: '정한 주기와\n실제로 한 간격이에요',
    body: '차례는 내가 정한 주기대로 알려요. 다른 날 4번 이상 완료하고 간격이 고르면 실제로 한 간격을 계산하고, 차이가 크면 주기를 바꿀지 물어봐요.',
    emptyTitle: '아직 루틴이 없어요',
    emptySub: '루틴을 만들고 할 때마다 완료하면 실제로 한 간격을 계산해요',
    newRoutine: '루틴 만들기',
    date: (mo: number, d: number) => `${mo}월 ${d}일`,
    lastDone: (day: string) => `마지막으로 ${day}에 했어요`,
    neverDone: '아직 한 기록이 없어요',
    setByMe: '내가 정함',
    recorded: '기록으로 계산',
    recordedCycle: (n: number) => `실제로는 ${n}일마다 했어요`,
    notEnough: '다른 날 4번 이상 완료하고 간격이 고르면 실제 간격을 계산해요',
  },
  en: {
    title: 'My chore cycles',
    heading: 'The cycles you set\nand what you actually do',
    body: 'Reminders follow the cycle you set. Once you complete a chore on 4 or more different days at a steady pace, we work out how often you actually do it, and ask before changing the cycle if it differs a lot.',
    emptyTitle: 'No routines yet',
    emptySub: 'Make a routine and complete it each time, and we’ll work out how often you do it',
    newRoutine: 'New routine',
    date: (mo: number, d: number) => `${MONTHS[mo - 1]} ${d}`,
    lastDone: (day: string) => `Last done ${day}`,
    neverDone: 'Not done yet',
    setByMe: 'Set by me',
    recorded: 'From records',
    recordedCycle: (n: number) => `You actually did it every ${n} days`,
    notEnough:
      'Complete it on 4 or more different days at a steady pace and we’ll work out the actual interval',
  },
  ja: {
    title: '私の生活周期',
    heading: '決めた周期と\n実際の間隔です',
    body: 'お知らせは自分で決めた周期どおりです。別々の日に4回以上完了して間隔がそろうと実際の間隔を計算し、差が大きいときは周期を変えるか聞きます。',
    emptyTitle: 'まだルーティンがありません',
    emptySub: 'ルーティンを作って毎回完了すると、実際の間隔を計算します',
    newRoutine: 'ルーティンを作る',
    date: (mo: number, d: number) => `${mo}月${d}日`,
    lastDone: (day: string) => `最後は${day}にしました`,
    neverDone: 'まだ記録がありません',
    setByMe: '自分で決めた',
    recorded: '記録から計算',
    recordedCycle: (n: number) => `実際は${n}日ごとにしていました`,
    notEnough: '別々の日に4回以上完了して間隔がそろうと、実際の間隔を計算します',
  },
});
