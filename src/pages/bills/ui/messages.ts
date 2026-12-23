import type { Bill } from '@/entities/daily-care';
import { defineMessages } from '@/shared/lib/i18n';

const md = (iso: string) => iso.split('-').slice(1).map(Number);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const koDate = (iso: string) => {
  const [m, d] = md(iso);
  return `${m}월 ${d}일`;
};
const enDate = (iso: string) => {
  const [m, d] = md(iso);
  return `${MONTHS[m - 1]} ${d}`;
};
const jaDate = (iso: string) => {
  const [m, d] = md(iso);
  return `${m}月${d}日`;
};

export const messages = defineMessages({
  ko: {
    title: '공과금·월세',
    note: '결제는 하지 않아요. 내는 날과 정한 날수 전에 아침 알림으로 알려 드려요.',
    add: '추가하기',
    emptyTitle: '적어 둔 공과금이 없어요',
    emptySub: '월세, 관리비, 통신비처럼\n매달 내는 것을 적어 두세요',
    sub: (b: Bill) =>
      [
        `매달 ${b.dayOfMonth}일`,
        b.amount != null ? `${b.amount.toLocaleString('ko-KR')}원` : null,
        `다음 ${koDate(b.nextDueOn)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    pay: '냈어요',
    paid: (name: string, next: string) => `${name} 냈어요. 다음은 ${koDate(next)}이에요`,
    error: '잠깐 문제가 생겼어요. 다시 시도해 주세요',
    addTitle: '공과금 추가',
    editTitle: '공과금 수정',
    name: '이름',
    namePlaceholder: '예: 월세, 관리비, 휴대폰 요금',
    amount: '금액(원, 선택)',
    amountPlaceholder: '매달 달라지면 비워 두세요',
    day: '매달 내는 날',
    dayPlaceholder: '1~31',
    dayError: '1부터 31 사이로 적어 주세요. 그 날이 없는 달은 말일로 알려요',
    remind: '미리 알림',
    remindDays: (d: number) => (d === 0 ? '당일만' : `${d}일 전`),
    save: '저장',
    delete: '삭제',
  },
  en: {
    title: 'Bills & rent',
    note: "We don't pay anything. We remind you in the morning on the due day and a few days before.",
    add: 'Add',
    emptyTitle: 'No bills yet',
    emptySub: 'Add things you pay every month,\nlike rent, utilities, or your phone',
    sub: (b: Bill) =>
      [
        `Monthly on day ${b.dayOfMonth}`,
        b.amount != null ? `₩${b.amount.toLocaleString('en-US')}` : null,
        `Next ${enDate(b.nextDueOn)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    pay: 'Paid',
    paid: (name: string, next: string) => `Marked ${name} as paid. Next is ${enDate(next)}`,
    error: 'Something went wrong. Please try again',
    addTitle: 'Add a bill',
    editTitle: 'Edit bill',
    name: 'Name',
    namePlaceholder: 'e.g. Rent, utilities, phone',
    amount: 'Amount (KRW, optional)',
    amountPlaceholder: 'Leave empty if it changes monthly',
    day: 'Day of month',
    dayPlaceholder: '1–31',
    dayError: "Enter 1 to 31. In months without that day, we'll use the last day",
    remind: 'Remind me',
    remindDays: (d: number) => (d === 0 ? 'On the day' : `${d} ${d === 1 ? 'day' : 'days'} before`),
    save: 'Save',
    delete: 'Delete',
  },
  ja: {
    title: '公共料金・家賃',
    note: '支払いはしません。支払日と決めた日数前に朝の通知でお知らせします。',
    add: '追加する',
    emptyTitle: '登録した支払いはありません',
    emptySub: '家賃、管理費、通信費など\n毎月払うものを登録してください',
    sub: (b: Bill) =>
      [
        `毎月${b.dayOfMonth}日`,
        b.amount != null ? `${b.amount.toLocaleString('ja-JP')}ウォン` : null,
        `次は${jaDate(b.nextDueOn)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    pay: '払いました',
    paid: (name: string, next: string) => `${name}を払いました。次は${jaDate(next)}です`,
    error: '問題が発生しました。もう一度お試しください',
    addTitle: '支払いを追加',
    editTitle: '支払いを編集',
    name: '名前',
    namePlaceholder: '例：家賃、管理費、携帯料金',
    amount: '金額（ウォン、任意）',
    amountPlaceholder: '毎月変わる場合は空欄で',
    day: '毎月の支払日',
    dayPlaceholder: '1〜31',
    dayError: '1から31の間で入力してください。その日がない月は末日にお知らせします',
    remind: '事前のお知らせ',
    remindDays: (d: number) => (d === 0 ? '当日のみ' : `${d}日前`),
    save: '保存',
    delete: '削除',
  },
});
