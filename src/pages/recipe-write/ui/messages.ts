import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    title: '레시피 적기',
    cta: '레시피 올리기',
    memoLabel: '한마디 (선택)',
    footnote: '가족 한 명이 확인하면 가족 레시피에 올라와요. 다른 사람에게 공개되지 않아요.',
    success: '레시피를 올렸어요. 가족이 확인하면 보여요',
  },
  en: {
    title: 'Write a recipe',
    cta: 'Post recipe',
    memoLabel: 'A note (optional)',
    footnote:
      "Once one family member checks it, it joins family recipes. It's never shown to anyone else.",
    success: 'Recipe posted. It shows once family checks it',
  },
  ja: {
    title: 'レシピを書く',
    cta: 'レシピを投稿',
    memoLabel: 'ひとこと（任意）',
    footnote: '家族の誰かが確認すると家族のレシピに載ります。他の人には公開されません。',
    success: 'レシピを投稿しました。家族が確認すると表示されます',
  },
});
