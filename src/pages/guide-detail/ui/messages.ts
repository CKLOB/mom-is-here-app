import { defineMessages } from '@/shared/lib/i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const messages = defineMessages({
  ko: {
    date: (m: number, d: number) => `${m}월 ${d}일`,
    openFailed: '원문을 열지 못했어요',
    verified: (date: string) => `출처 · ${date} 내용 확인`,
    source: '원문',
    askParents: '막히면 엄빠에게 물어보기',
  },
  en: {
    date: (m: number, d: number) => `${MONTHS[m - 1]} ${d}`,
    openFailed: "Couldn't open the source",
    verified: (date: string) => `Source · checked ${date}`,
    source: 'Source',
    askParents: 'Stuck? Ask Mom & Dad',
  },
  ja: {
    date: (m: number, d: number) => `${m}月${d}日`,
    openFailed: '原文を開けませんでした',
    verified: (date: string) => `出典 · ${date}に内容確認`,
    source: '原文',
    askParents: '困ったらママパパに聞く',
  },
});
