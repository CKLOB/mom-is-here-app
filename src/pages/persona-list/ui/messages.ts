import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    chatting: '대화 중',
    title: '내 AI 가족',
    emptyTitle: '아직 만든 AI 가족이 없어요',
    emptySub: '이름과 사진, 특징을 정하면 엄빠 탭에서 그 가족과 이야기할 수 있어요',
    limit: (n: number) => `${n}개까지 만들 수 있어요`,
    create: '새 AI 가족 만들기',
    note: '내가 만든 가상의 인물이에요. 실제 그 사람이 한 말이 아니라 AI가 쓴 말이에요.',
  },
  en: {
    chatting: 'Chatting',
    title: 'My AI family',
    emptyTitle: 'No AI family members yet',
    emptySub: 'Set a name, photo and traits, then talk with them in the Mom & Dad tab',
    limit: (n: number) => `You can make up to ${n}`,
    create: 'Create new AI family member',
    note: "This is a made-up character. The AI writes these words; the real person didn't say them.",
  },
  ja: {
    chatting: '会話中',
    title: 'マイAI家族',
    emptyTitle: 'まだ作ったAI家族がいません',
    emptySub: '名前と写真、特徴を決めると、ママパパタブでその家族と話せます',
    limit: (n: number) => `${n}人まで作れます`,
    create: '新しいAI家族を作る',
    note: '自分で作った架空の人物です。実際の本人の言葉ではなく、AIが書いた言葉です。',
  },
});
