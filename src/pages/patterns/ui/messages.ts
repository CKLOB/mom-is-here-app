import { defineMessages } from '@/shared/lib/i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const messages = defineMessages({
  ko: {
    title: '짐작한 생활 패턴',
    heading: '완료 기록으로\n생활 패턴을 짐작했어요',
    body: '기기 없이 동작해서 세탁물 양이나 재고는 볼 수 없어요. ‘관측’은 내가 완료한 기록으로 계산한 주기이고, ‘짐작’은 아직 기록이 부족해 처음 정한 주기예요.',
    emptyTitle: '아직 짐작할 기록이 없어요',
    emptySub: '루틴을 만들고 할 때마다 완료하면 주기를 계산해요',
    newRoutine: '루틴 만들기',
    date: (mo: number, d: number) => `${mo}월 ${d}일`,
    lastDone: (day: string) => `마지막으로 ${day}에 했어요`,
    neverDone: '아직 한 기록이 없어요',
  },
  en: {
    title: 'Guessed life patterns',
    heading: 'We guessed your patterns\nfrom what you’ve done',
    body: 'This works without any devices, so we can’t see how much laundry or stock you have. “Logged” cycles come from tasks you completed. “Estimated” cycles are the starting ones we set because there aren’t enough records yet.',
    emptyTitle: 'Nothing to guess from yet',
    emptySub: 'Make a routine and complete it each time, and we’ll work out the cycle',
    newRoutine: 'New routine',
    date: (mo: number, d: number) => `${MONTHS[mo - 1]} ${d}`,
    lastDone: (day: string) => `Last done ${day}`,
    neverDone: 'Not done yet',
  },
  ja: {
    title: '推測した生活パターン',
    heading: '完了記録から\n生活パターンを推測しました',
    body: '機器なしで動くので、洗濯物の量や在庫はわかりません。「記録」は完了した記録から計算した周期で、「推定」はまだ記録が足りないため最初に決めた周期です。',
    emptyTitle: 'まだ推測できる記録がありません',
    emptySub: 'ルーティンを作って毎回完了すると、周期を計算します',
    newRoutine: 'ルーティンを作る',
    date: (mo: number, d: number) => `${mo}月${d}日`,
    lastDone: (day: string) => `最後は${day}にしました`,
    neverDone: 'まだ記録がありません',
  },
});
