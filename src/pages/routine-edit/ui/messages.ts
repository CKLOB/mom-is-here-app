import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    last: { '0': '오늘', '1': '어제', '3': '3일 전', '7': '일주일 전', '?': '기억 안 나요' },
    createFailed: (n: string) => `'${n}' 루틴을 만들지 못했어요. 다시 시도해 주세요`,
    created: (n: string, due: string) => `'${n}' 루틴을 만들었어요 · 다음 차례 ${due}`,
    title: '루틴 추가',
    create: '루틴 만들기',
    fromChatHint: (hint: string) =>
      `AI가 제안한 할 일이에요 · ${hint}. 분야와 주기를 확인하고 만들어 주세요.`,
    fromChat: 'AI가 제안한 할 일이에요. 분야와 주기를 확인하고 만들어 주세요.',
    nameLabel: '무엇을 할까요?',
    namePlaceholder: '예: 빨래, 화장실 청소, 화분 물 주기',
    category: '분야',
    cycle: '얼마나 자주?',
    lastDone: '마지막으로 한 날',
    unknownNote:
      '괜찮아요. 일단 짐작으로 잡아두고 ‘추정’으로 표시할게요. 한 번 완료하면 기록으로 바뀌어요.',
    remind: '차례가 되면 알려주기',
    remindSub: '잔소리 · 알림 설정의 강도와 조용한 시간을 따라요',
    remindLabel: '차례 알림',
  },
  en: {
    last: {
      '0': 'Today',
      '1': 'Yesterday',
      '3': '3 days ago',
      '7': 'A week ago',
      '?': "Don't remember",
    },
    createFailed: (n: string) => `Couldn't create the '${n}' routine. Please try again`,
    created: (n: string, due: string) => `Created '${n}' · next up ${due}`,
    title: 'Add routine',
    create: 'Create routine',
    fromChatHint: (hint: string) =>
      `Suggested by AI · ${hint}. Check the category and cycle, then create it.`,
    fromChat: 'Suggested by AI. Check the category and cycle, then create it.',
    nameLabel: 'What do you want to do?',
    namePlaceholder: 'e.g. Laundry, clean the bathroom, water plants',
    category: 'Category',
    cycle: 'How often?',
    lastDone: 'Last done',
    unknownNote:
      "No problem. We'll make a guess for now and mark it “Estimated.” Once you complete it, it becomes a real record.",
    remind: 'Remind me when it’s due',
    remindSub: 'Follows the level and quiet hours in Nudges · notifications',
    remindLabel: 'Due reminder',
  },
  ja: {
    last: { '0': '今日', '1': '昨日', '3': '3日前', '7': '1週間前', '?': '覚えていません' },
    createFailed: (n: string) => `「${n}」のルーティンを作れませんでした。もう一度お試しください`,
    created: (n: string, due: string) => `「${n}」のルーティンを作りました · 次は${due}`,
    title: 'ルーティンを追加',
    create: 'ルーティンを作る',
    fromChatHint: (hint: string) =>
      `AIが提案したタスクです · ${hint}。分野と周期を確認して作ってください。`,
    fromChat: 'AIが提案したタスクです。分野と周期を確認して作ってください。',
    nameLabel: '何をしますか？',
    namePlaceholder: '例: 洗濯、トイレ掃除、植木の水やり',
    category: '分野',
    cycle: 'どのくらいの頻度？',
    lastDone: '最後にした日',
    unknownNote:
      '大丈夫です。ひとまず推測で設定して「推定」と表示します。一度完了すると記録に変わります。',
    remind: '時間になったら知らせる',
    remindSub: 'リマインド · 通知設定の強さと静かな時間に従います',
    remindLabel: 'タスク通知',
  },
});
